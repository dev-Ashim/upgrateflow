import { colors } from '../../theme';

export default function MiniBarChart({ data, height = 140 }) {
  const maxValue = Math.max(1, ...data.map(d => d.value));
  return (
    <div className="bar-chart" style={{ height }}>
      {data.map((point, index) => {
        const barHeight = Math.max(4, (point.value / maxValue) * (height - 32));
        return (
          <div key={index} className="bar-chart-col">
            <span className="caption-medium" style={{ marginBottom: 6, color: colors.textPrimary }}>{point.value}</span>
            <div className="bar-chart-track" style={{ height: height - 32 }}>
              <div
                className="bar-chart-bar"
                style={{
                  height: barHeight,
                  backgroundColor: point.value === maxValue ? colors.primary : colors.primarySoft,
                  animationDelay: `${index * 0.05}s`,
                }}
              />
            </div>
            <span className="caption" style={{ marginTop: 8 }}>{point.label}</span>
          </div>
        );
      })}
    </div>
  );
}
