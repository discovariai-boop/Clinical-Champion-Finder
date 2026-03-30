import { useEffect, useState, useRef, useCallback } from "react";
import { BedState } from "@workspace/api-client-react/src/generated/api.schemas";

type WSMessage = {
  type: string;
  data: {
    beds: BedState[];
    offlineMode: boolean;
    timestamp: string;
  };
  offlineMode?: boolean;
};

const MAX_RETRIES = 5;

export function useWebSocket() {
  const [beds, setBeds] = useState<BedState[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const retriesRef = useRef(0);

  const connect = useCallback(() => {
    if (retriesRef.current >= MAX_RETRIES) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/vitals`;

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      return;
    }

    ws.onopen = () => {
      setIsConnected(true);
      retriesRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data as string);
        if (message.type === "ward_state" && message.data?.beds) {
          setBeds(message.data.beds);
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      retriesRef.current += 1;
      if (retriesRef.current < MAX_RETRIES) {
        const delay = Math.min(3000 * retriesRef.current, 15000);
        reconnectTimeoutRef.current = setTimeout(connect, delay);
      }
    };

    ws.onerror = () => {
      ws.close();
    };

    wsRef.current = ws;
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimeoutRef.current);
      retriesRef.current = MAX_RETRIES;
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { beds, isConnected };
}
