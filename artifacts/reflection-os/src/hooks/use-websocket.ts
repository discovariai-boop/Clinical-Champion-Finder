import { useEffect, useState, useRef } from "react";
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

export function useWebSocket() {
  const [beds, setBeds] = useState<BedState[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const connect = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/vitals`;

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setIsConnected(true);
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
      reconnectTimeoutRef.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };

    wsRef.current = ws;
  };

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return { beds, isConnected };
}
