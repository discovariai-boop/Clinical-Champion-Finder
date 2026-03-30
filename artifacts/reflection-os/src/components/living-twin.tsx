import { useMemo } from "react";
import { TwinStateStatus, TwinStateTwinGlowZone } from "@workspace/api-client-react/src/generated/api.schemas";

interface LivingTwinProps {
  size?: number;
  status: TwinStateStatus;
  heartRate: number;
  spo2: number;
  respiratoryRate: number;
  glowZone: TwinStateTwinGlowZone;
  pulseRate: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

export function LivingTwin({
  size = 120,
  status,
  heartRate,
  spo2,
  respiratoryRate,
  glowZone,
  pulseRate,
}: LivingTwinProps) {
  const skinColor = useMemo(() => {
    const clamped = Math.max(84, Math.min(98, spo2));
    if (clamped >= 90) {
      const t = (clamped - 90) / 8;
      return lerpColor("#c0c8d8", "#a8e0a0", t);
    } else {
      const t = (clamped - 84) / 6;
      return lerpColor("#7080a0", "#c0c8d8", t);
    }
  }, [spo2]);

  const breatheDuration = respiratoryRate > 0 ? Math.round(60000 / respiratoryRate) : 3750;
  const heartDuration = heartRate > 0 ? Math.round(60000 / heartRate) : 800;
  const glowDuration = pulseRate > 0 ? Math.round(2000 / pulseRate) : 2000;

  const isChestGlow = glowZone === "chest" || glowZone === "full_body";
  const isHeartGlow = glowZone === "heart" || glowZone === "full_body";
  const isFullBodyGlow = glowZone === "full_body";

  const outlineColor =
    status === "critical"
      ? "#e84b4b"
      : status === "warning"
        ? "#f5a623"
        : "#4a90d9";

  const glowColor =
    status === "critical"
      ? "rgba(232,75,75,0.7)"
      : status === "warning"
        ? "rgba(245,166,35,0.6)"
        : "rgba(74,144,217,0.3)";

  const glowDimColor =
    status === "critical"
      ? "rgba(232,75,75,0.1)"
      : status === "warning"
        ? "rgba(245,166,35,0.1)"
        : "rgba(74,144,217,0.0)";

  const dropShadow =
    status === "critical"
      ? "drop-shadow(0 0 12px rgba(232,75,75,0.6))"
      : status === "warning"
        ? "drop-shadow(0 0 8px rgba(245,166,35,0.5))"
        : "drop-shadow(0 0 4px rgba(74,144,217,0.3))";

  const uniqueId = `twin-${status}-${Math.floor(size)}`;
  const breatheId = `breathe-${uniqueId}`;
  const heartId = `heartbeat-${uniqueId}`;
  const glowId = `glow-${uniqueId}`;
  const filterId = `blur-${uniqueId}`;

  return (
    <div
      style={{ width: size, height: size * 1.5, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <svg
        viewBox="0 0 100 150"
        width="100%"
        height="100%"
        style={{ overflow: "visible", filter: dropShadow }}
      >
        <defs>
          <filter id={filterId}>
            <feGaussianBlur stdDeviation="2" result="blurred" />
            <feMerge>
              <feMergeNode in="blurred" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <style>{`
            @keyframes ${breatheId} {
              0%, 100% { transform: scaleY(1) translateY(0); }
              50% { transform: scaleY(1.04) translateY(-1px); }
            }
            @keyframes ${heartId} {
              0%, 100% { transform: scale(1); }
              15% { transform: scale(1.2); }
              30% { transform: scale(1); }
              45% { transform: scale(1.15); }
              60% { transform: scale(1); }
            }
            @keyframes ${glowId} {
              0%, 100% { fill: ${glowDimColor}; }
              50% { fill: ${glowColor}; }
            }
          `}</style>
        </defs>

        {/* Head */}
        <circle
          cx="50" cy="18" r="13"
          fill={isFullBodyGlow && status !== "stable" ? "none" : "none"}
          stroke={outlineColor}
          strokeWidth="2"
        />
        {isFullBodyGlow && status !== "stable" && (
          <circle
            cx="50" cy="18" r="13"
            fill="none"
            stroke={glowColor}
            strokeWidth="3"
            style={{ animation: `${glowId} ${glowDuration}ms ease-in-out infinite` }}
          />
        )}

        {/* Neck */}
        <rect
          x="45" y="31" width="10" height="8"
          fill="none"
          stroke={outlineColor}
          strokeWidth="1.5"
        />

        {/* Left Arm */}
        <rect
          x="20" y="45" width="8" height="46" rx="4"
          fill={isFullBodyGlow && status !== "stable" ? glowDimColor : "none"}
          stroke={outlineColor}
          strokeWidth="1.5"
          style={isFullBodyGlow && status !== "stable" ? { animation: `${glowId} ${glowDuration}ms ease-in-out infinite` } : undefined}
        />

        {/* Right Arm */}
        <rect
          x="72" y="45" width="8" height="46" rx="4"
          fill={isFullBodyGlow && status !== "stable" ? glowDimColor : "none"}
          stroke={outlineColor}
          strokeWidth="1.5"
          style={isFullBodyGlow && status !== "stable" ? { animation: `${glowId} ${glowDuration}ms ease-in-out infinite` } : undefined}
        />

        {/* Left Leg */}
        <rect
          x="35" y="97" width="12" height="48" rx="5"
          fill={isFullBodyGlow && status !== "stable" ? glowDimColor : "none"}
          stroke={outlineColor}
          strokeWidth="1.5"
          style={isFullBodyGlow && status !== "stable" ? { animation: `${glowId} ${glowDuration}ms ease-in-out infinite` } : undefined}
        />

        {/* Right Leg */}
        <rect
          x="53" y="97" width="12" height="48" rx="5"
          fill={isFullBodyGlow && status !== "stable" ? glowDimColor : "none"}
          stroke={outlineColor}
          strokeWidth="1.5"
          style={isFullBodyGlow && status !== "stable" ? { animation: `${glowId} ${glowDuration}ms ease-in-out infinite` } : undefined}
        />

        {/* Torso — breathing animation */}
        <g style={{ transformOrigin: "50px 70px", animation: `${breatheId} ${breatheDuration}ms ease-in-out infinite` }}>
          <rect
            x="30" y="39" width="40" height="60" rx="8"
            fill={skinColor}
            fillOpacity="0.15"
            stroke={outlineColor}
            strokeWidth="2"
          />

          {/* Chest glow overlay */}
          {isChestGlow && status !== "stable" && (
            <rect
              x="30" y="39" width="40" height="60" rx="8"
              fill={glowDimColor}
              style={{ animation: `${glowId} ${glowDuration}ms ease-in-out infinite` }}
            />
          )}

          {/* Heart zone — always visible, always pulsing */}
          <circle
            cx="58" cy="55" r={status === "stable" ? 5 : 6}
            fill={status === "stable" ? "rgba(74,144,217,0.6)" : glowDimColor}
            stroke={outlineColor}
            strokeWidth="1"
            style={{
              transformOrigin: "58px 55px",
              animation: `${heartId} ${heartDuration}ms ease-in-out infinite`,
            }}
          />

          {/* Heart glow when cardiac issue */}
          {isHeartGlow && status !== "stable" && (
            <circle
              cx="58" cy="55" r="9"
              fill={glowDimColor}
              style={{
                transformOrigin: "58px 55px",
                animation: `${heartId} ${heartDuration}ms ease-in-out infinite, ${glowId} ${glowDuration}ms ease-in-out infinite`,
              }}
            />
          )}

          {/* Skin fill tint based on SpO2 */}
          <rect
            x="30" y="39" width="40" height="60" rx="8"
            fill={skinColor}
            fillOpacity="0.08"
            style={{ pointerEvents: "none" }}
          />
        </g>
      </svg>
    </div>
  );
}
