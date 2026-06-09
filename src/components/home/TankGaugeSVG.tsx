import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Rect,
  Circle,
  Ellipse,
  Line,
  Path,
  Text as SvgText,
  Polygon,
  Defs,
  ClipPath,
  G,
} from 'react-native-svg';

interface TankGaugeSVGProps {
  percentage: number;
  color: string;
  id: string;
  fuelType?: string;
}

function clamp(v: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

export function TankGaugeSVG({
  percentage,
  color,
  id,
  fuelType = 'DIESEL',
}: TankGaugeSVGProps) {
  const [animPct, setAnimPct] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setAnimPct(clamp(percentage)), 80);
    return () => clearTimeout(t);
  }, [percentage]);

  const pct = clamp(animPct);
  const arcTotal = 110;
  const fillLen = (pct / 100) * arcTotal;

  const needleAngle = Math.PI - (pct / 100) * Math.PI;
  const needleR = 26;
  const cx = 83, cy = 66;
  const nx = cx + needleR * Math.cos(needleAngle);
  const ny = cy - needleR * Math.sin(needleAngle);

  const tankTop = 22, tankBottom = 110;
  const fuelY = tankBottom - (pct / 100) * (tankBottom - tankTop);
  const label = (fuelType ?? 'DIESEL').toUpperCase();

  return (
    <View style={styles.container}>
      <Svg width={166} height={148} viewBox="0 0 166 148">
        <Defs>
          <ClipPath id={`tc-${id}`}>
            <Rect x="8" y="22" width="150" height="88" rx={44} />
          </ClipPath>
        </Defs>

        {/* Shadow */}
        <Ellipse cx={83} cy={126} rx={66} ry={5} fill="#b0bec8" opacity={0.35} />

        {/* Tank body */}
        <Rect x={8} y={22} width={150} height={88} rx={44} fill="#d4e4f0" stroke="#90afc8" strokeWidth={2} />

        {/* Gloss */}
        <Rect x={18} y={26} width={130} height={18} rx={12} fill="white" opacity={0.2} />

        {/* Fuel fill */}
        <Rect
          x={8}
          y={fuelY}
          width={150}
          height={tankBottom - fuelY + 2}
          fill={color}
          opacity={0.48}
          clipPath={`url(#tc-${id})`}
        />

        {/* Tank outline over fill */}
        <Rect x={8} y={22} width={150} height={88} rx={44} fill="none" stroke="#90afc8" strokeWidth={2} />

        {/* End caps */}
        <Ellipse cx={8} cy={66} rx={13} ry={31} fill="#b8d0e4" stroke="#90afc8" strokeWidth={1.2} />
        <Ellipse cx={158} cy={66} rx={13} ry={31} fill="#b8d0e4" stroke="#90afc8" strokeWidth={1.2} />

        {/* Pipes */}
        <Rect x={56} y={2} width={7} height={22} rx={2.5} fill="#8aa0b8" stroke="#607888" strokeWidth={0.7} />
        <Rect x={51} y={0} width={17} height={5} rx={1.5} fill="#607888" />
        <Rect x={103} y={2} width={7} height={22} rx={2.5} fill="#8aa0b8" stroke="#607888" strokeWidth={0.7} />
        <Rect x={98} y={0} width={17} height={5} rx={1.5} fill="#607888" />
        <Rect x={63} y={2} width={46} height={3.5} rx={1.5} fill="#8aa0b8" />

        {/* Hazard sign */}
        <Polygon points="16,54 25,38 34,54" fill="#fbbf24" stroke="#d97706" strokeWidth={0.8} />
        <SvgText x={25} y={51} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#1c1917">!</SvgText>

        {/* Gauge face */}
        <Circle cx={cx} cy={cy} r={34} fill="white" opacity={0.88} stroke="#b0c8dc" strokeWidth={1} />

        {/* Arc bands - Red zone (0-20%) */}
        <Path
          d={`M${cx - 28},${cy} A28,28 0 0,1 ${cx + 28},${cy}`}
          fill="none"
          stroke="#ef4444"
          strokeWidth={10}
          strokeLinecap="butt"
          strokeDasharray={`${0.2 * arcTotal} ${arcTotal}`}
          opacity={0.28}
        />
        {/* Arc bands - Yellow zone (20-50%) */}
        <Path
          d={`M${cx - 28},${cy} A28,28 0 0,1 ${cx + 28},${cy}`}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={10}
          strokeLinecap="butt"
          strokeDasharray={`${0.3 * arcTotal} ${arcTotal}`}
          strokeDashoffset={-0.2 * arcTotal}
          opacity={0.28}
        />
        {/* Arc bands - Green zone (50-100%) */}
        <Path
          d={`M${cx - 28},${cy} A28,28 0 0,1 ${cx + 28},${cy}`}
          fill="none"
          stroke="#22c55e"
          strokeWidth={10}
          strokeLinecap="butt"
          strokeDasharray={`${0.5 * arcTotal} ${arcTotal}`}
          strokeDashoffset={-0.5 * arcTotal}
          opacity={0.28}
        />

        {/* Active fill arc */}
        {pct > 0 && (
          <Path
            d={`M${cx - 28},${cy} A28,28 0 0,1 ${cx + 28},${cy}`}
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeLinecap="butt"
            strokeDasharray={`${fillLen} ${arcTotal - fillLen}`}
          />
        )}

        {/* Ticks */}
        <Line x1={cx - 28} y1={cy} x2={cx - 33} y2={cy} stroke="#64748b" strokeWidth={1} />
        <Line x1={cx + 28} y1={cy} x2={cx + 33} y2={cy} stroke="#64748b" strokeWidth={1} />
        <Line x1={cx} y1={cy - 28} x2={cx} y2={cy - 33} stroke="#64748b" strokeWidth={1} />

        {/* Needle */}
        <Line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke="#1e293b"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Circle cx={cx} cy={cy} r={3.5} fill="#1e293b" />
        <Circle cx={cx} cy={cy} r={1.5} fill="white" />

        {/* % text */}
        <SvgText x={cx} y={cy - 7} textAnchor="middle" fontSize={11} fontWeight="bold" fill={color}>
          {Math.round(pct)}%
        </SvgText>

        {/* Fuel badge */}
        <Rect x={cx - 22} y={cy + 5} width={44} height={13} rx={3} fill="#fbbf24" />
        <SvgText
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          fontSize={7}
          fontWeight="bold"
          fill="#1c1917"
          letterSpacing={1}
        >
          {label}
        </SvgText>

        {/* Stand legs */}
        <Rect x={38} y={108} width={8} height={18} rx={2} fill="#8aa0b8" />
        <Rect x={120} y={108} width={8} height={18} rx={2} fill="#8aa0b8" />
        <Rect x={30} y={123} width={106} height={5} rx={2} fill="#7a90a8" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
