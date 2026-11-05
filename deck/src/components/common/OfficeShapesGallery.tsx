import React from 'react';

export interface ShapeDefinition {
  id: string;
  name: string;
  category: string;
  renderSvg: (width: number, height: number, fill: string, stroke: string, strokeWidth: number) => React.ReactNode;
}

export const OFFICE_SHAPES: ShapeDefinition[] = [
  // --- Lines ---
  {
    id: 'line',
    name: 'Line',
    category: 'Lines',
    renderSvg: (w, h, fill, stroke, sw) => (
      <line x1={4} y1={h - 4} x2={w - 4} y2={4} stroke={stroke} strokeWidth={Math.max(sw, 2)} strokeLinecap="round" />
    )
  },
  {
    id: 'arrow-line',
    name: 'Arrow Line',
    category: 'Lines',
    renderSvg: (w, h, fill, stroke, sw) => (
      <g>
        <line x1={4} y1={h - 4} x2={w - 6} y2={6} stroke={stroke} strokeWidth={Math.max(sw, 2)} strokeLinecap="round" />
        <polygon points={`${w - 2},2 ${w - 10},4 ${w - 4},10`} fill={stroke} />
      </g>
    )
  },
  {
    id: 'double-arrow-line',
    name: 'Double Arrow Line',
    category: 'Lines',
    renderSvg: (w, h, fill, stroke, sw) => (
      <g>
        <line x1={8} y1={h - 8} x2={w - 8} y2={8} stroke={stroke} strokeWidth={Math.max(sw, 2)} />
        <polygon points={`${w - 2},2 ${w - 10},4 ${w - 4},10`} fill={stroke} />
        <polygon points={`2,${h - 2} 10,${h - 4} 4,${h - 10}`} fill={stroke} />
      </g>
    )
  },

  // --- Rectangles ---
  {
    id: 'rectangle',
    name: 'Rectangle',
    category: 'Rectangles',
    renderSvg: (w, h, fill, stroke, sw) => (
      <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} fill={fill} stroke={stroke} strokeWidth={sw} />
    )
  },
  {
    id: 'rounded-rectangle',
    name: 'Rounded Rectangle',
    category: 'Rectangles',
    renderSvg: (w, h, fill, stroke, sw) => (
      <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} rx={Math.min(w, h) * 0.18} fill={fill} stroke={stroke} strokeWidth={sw} />
    )
  },
  {
    id: 'snip-single-corner',
    name: 'Snip Single Corner',
    category: 'Rectangles',
    renderSvg: (w, h, fill, stroke, sw) => {
      const cut = Math.min(w, h) * 0.25;
      const pts = `${cut},0 ${w},0 ${w},${h} 0,${h} 0,${cut}`;
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },

  // --- Basic Shapes ---
  {
    id: 'circle',
    name: 'Oval / Circle',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => (
      <ellipse cx={w / 2} cy={h / 2} rx={(w - sw) / 2} ry={(h - sw) / 2} fill={fill} stroke={stroke} strokeWidth={sw} />
    )
  },
  {
    id: 'triangle',
    name: 'Isosceles Triangle',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => (
      <polygon points={`${w / 2},${sw / 2} ${w - sw / 2},${h - sw / 2} ${sw / 2},${h - sw / 2}`} fill={fill} stroke={stroke} strokeWidth={sw} />
    )
  },
  {
    id: 'right-triangle',
    name: 'Right Triangle',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => (
      <polygon points={`${sw / 2},${sw / 2} ${sw / 2},${h - sw / 2} ${w - sw / 2},${h - sw / 2}`} fill={fill} stroke={stroke} strokeWidth={sw} />
    )
  },
  {
    id: 'diamond',
    name: 'Diamond',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => (
      <polygon points={`${w / 2},${sw / 2} ${w - sw / 2},${h / 2} ${w / 2},${h - sw / 2} ${sw / 2},${h / 2}`} fill={fill} stroke={stroke} strokeWidth={sw} />
    )
  },
  {
    id: 'parallelogram',
    name: 'Parallelogram',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => {
      const skew = w * 0.22;
      return <polygon points={`${skew},${sw / 2} ${w - sw / 2},${sw / 2} ${w - skew},${h - sw / 2} ${sw / 2},${h - sw / 2}`} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'trapezoid',
    name: 'Trapezoid',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => {
      const cut = w * 0.2;
      return <polygon points={`${cut},${sw / 2} ${w - cut},${sw / 2} ${w - sw / 2},${h - sw / 2} ${sw / 2},${h - sw / 2}`} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'hexagon',
    name: 'Hexagon',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => {
      const r = Math.min(w, h) / 2 - sw;
      const cx = w / 2;
      const cy = h / 2;
      const pts = Array.from({ length: 6 }).map((_, i) => {
        const a = (i * Math.PI) / 3;
        return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
      }).join(' ');
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'heart',
    name: 'Heart',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => (
      <path
        d={`M ${w / 2} ${h * 0.85} 
           C ${w * 0.1} ${h * 0.55}, 0 ${h * 0.25}, ${w * 0.25} ${h * 0.12} 
           C ${w * 0.4} ${h * 0.05}, ${w / 2} ${h * 0.25}, ${w / 2} ${h * 0.3} 
           C ${w / 2} ${h * 0.25}, ${w * 0.6} ${h * 0.05}, ${w * 0.75} ${h * 0.12} 
           C ${w} ${h * 0.25}, ${w * 0.9} ${h * 0.55}, ${w / 2} ${h * 0.85} Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
      />
    )
  },
  {
    id: 'lightning',
    name: 'Lightning Bolt',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => (
      <polygon
        points={`${w * 0.52},2 ${w * 0.18},${h * 0.52} ${w * 0.48},${h * 0.52} ${w * 0.38},${h - 2} ${w * 0.82},${h * 0.42} ${w * 0.52},${h * 0.42}`}
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
      />
    )
  },
  {
    id: 'smiley',
    name: 'Smiley Face',
    category: 'Basic Shapes',
    renderSvg: (w, h, fill, stroke, sw) => (
      <g>
        <ellipse cx={w / 2} cy={h / 2} rx={(w - sw) / 2} ry={(h - sw) / 2} fill={fill} stroke={stroke} strokeWidth={sw} />
        <circle cx={w * 0.35} cy={h * 0.38} r={Math.min(w, h) * 0.06} fill={stroke} />
        <circle cx={w * 0.65} cy={h * 0.38} r={Math.min(w, h) * 0.06} fill={stroke} />
        <path d={`M ${w * 0.28} ${h * 0.62} Q ${w / 2} ${h * 0.82} ${w * 0.72} ${h * 0.62}`} stroke={stroke} strokeWidth={sw} fill="none" strokeLinecap="round" />
      </g>
    )
  },

  // --- Block Arrows ---
  {
    id: 'right-arrow',
    name: 'Right Arrow',
    category: 'Block Arrows',
    renderSvg: (w, h, fill, stroke, sw) => {
      const stemH = h * 0.38;
      const headW = w * 0.35;
      const y1 = (h - stemH) / 2;
      const y2 = y1 + stemH;
      const pts = `0,${y1} ${w - headW},${y1} ${w - headW},0 ${w},${h / 2} ${w - headW},${h} ${w - headW},${y2} 0,${y2}`;
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'left-arrow',
    name: 'Left Arrow',
    category: 'Block Arrows',
    renderSvg: (w, h, fill, stroke, sw) => {
      const stemH = h * 0.38;
      const headW = w * 0.35;
      const y1 = (h - stemH) / 2;
      const y2 = y1 + stemH;
      const pts = `${headW},${y1} ${w},${y1} ${w},${y2} ${headW},${y2} ${headW},${h} 0,${h / 2} ${headW},0`;
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'up-arrow',
    name: 'Up Arrow',
    category: 'Block Arrows',
    renderSvg: (w, h, fill, stroke, sw) => {
      const stemW = w * 0.38;
      const headH = h * 0.35;
      const x1 = (w - stemW) / 2;
      const x2 = x1 + stemW;
      const pts = `${w / 2},0 ${w},${headH} ${x2},${headH} ${x2},${h} ${x1},${h} ${x1},${headH} 0,${headH}`;
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'down-arrow',
    name: 'Down Arrow',
    category: 'Block Arrows',
    renderSvg: (w, h, fill, stroke, sw) => {
      const stemW = w * 0.38;
      const headH = h * 0.35;
      const x1 = (w - stemW) / 2;
      const x2 = x1 + stemW;
      const pts = `${x1},0 ${x2},0 ${x2},${h - headH} ${w},${h - headH} ${w / 2},${h} 0,${h - headH} ${x1},${h - headH}`;
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'left-right-arrow',
    name: 'Left-Right Arrow',
    category: 'Block Arrows',
    renderSvg: (w, h, fill, stroke, sw) => {
      const stemH = h * 0.32;
      const headW = w * 0.28;
      const y1 = (h - stemH) / 2;
      const y2 = y1 + stemH;
      const pts = `${headW},${y1} ${w - headW},${y1} ${w - headW},0 ${w},${h / 2} ${w - headW},${h} ${w - headW},${y2} ${headW},${y2} ${headW},${h} 0,${h / 2} ${headW},0`;
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },

  // --- Equation Shapes ---
  {
    id: 'plus',
    name: 'Plus Sign',
    category: 'Equation Shapes',
    renderSvg: (w, h, fill, stroke, sw) => {
      const barW = w * 0.3;
      const barH = h * 0.3;
      const x1 = (w - barW) / 2;
      const x2 = x1 + barW;
      const y1 = (h - barH) / 2;
      const y2 = y1 + barH;
      const pts = `${x1},0 ${x2},0 ${x2},${y1} ${w},${y1} ${w},${y2} ${x2},${y2} ${x2},${h} ${x1},${h} ${x1},${y2} 0,${y2} 0,${y1} ${x1},${y1}`;
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'minus',
    name: 'Minus Sign',
    category: 'Equation Shapes',
    renderSvg: (w, h, fill, stroke, sw) => {
      const barH = h * 0.28;
      const y = (h - barH) / 2;
      return <rect x={0} y={y} width={w} height={barH} rx={1} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'multiply',
    name: 'Multiply',
    category: 'Equation Shapes',
    renderSvg: (w, h, fill, stroke, sw) => {
      const cx = w / 2;
      const cy = h / 2;
      return (
        <g transform={`rotate(45 ${cx} ${cy})`}>
          <rect x={w * 0.35} y={0} width={w * 0.3} height={h} fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x={0} y={h * 0.35} width={w} height={h * 0.3} fill={fill} stroke={stroke} strokeWidth={sw} />
        </g>
      );
    }
  },

  // --- Stars and Banners ---
  {
    id: 'star-5',
    name: '5-Point Star',
    category: 'Stars & Banners',
    renderSvg: (w, h, fill, stroke, sw) => {
      const cx = w / 2;
      const cy = h / 2;
      const spikes = 5;
      const outerRadius = Math.min(w, h) / 2 - sw;
      const innerRadius = outerRadius * 0.42;
      let points = '';
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        points += `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r} `;
      }
      return <polygon points={points.trim()} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'star-4',
    name: '4-Point Star',
    category: 'Stars & Banners',
    renderSvg: (w, h, fill, stroke, sw) => {
      const cx = w / 2;
      const cy = h / 2;
      const spikes = 4;
      const outerRadius = Math.min(w, h) / 2 - sw;
      const innerRadius = outerRadius * 0.35;
      let points = '';
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        points += `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r} `;
      }
      return <polygon points={points.trim()} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  },
  {
    id: 'banner-ribbon',
    name: 'Banner Ribbon',
    category: 'Stars & Banners',
    renderSvg: (w, h, fill, stroke, sw) => (
      <path
        d={`M 0 0 L ${w} 0 L ${w * 0.88} ${h / 2} L ${w} ${h} L 0 ${h} L ${w * 0.12} ${h / 2} Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
      />
    )
  },

  // --- Callouts ---
  {
    id: 'speech-bubble',
    name: 'Speech Callout',
    category: 'Callouts',
    renderSvg: (w, h, fill, stroke, sw) => (
      <path
        d={`M 4 2 H ${w - 4} Q ${w - 2} 2 ${w - 2} 4 V ${h * 0.72} Q ${w - 2} ${h * 0.74} ${w - 4} ${h * 0.74} H ${w * 0.45} L ${w * 0.25} ${h - 2} L ${w * 0.3} ${h * 0.74} H 4 Q 2 ${h * 0.74} 2 ${h * 0.72} V 4 Q 2 2 4 2 Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
      />
    )
  },
  {
    id: 'thought-bubble',
    name: 'Thought Callout',
    category: 'Callouts',
    renderSvg: (w, h, fill, stroke, sw) => (
      <g>
        <ellipse cx={w * 0.52} cy={h * 0.42} rx={w * 0.42} ry={h * 0.36} fill={fill} stroke={stroke} strokeWidth={sw} />
        <circle cx={w * 0.25} cy={h * 0.82} r={Math.min(w, h) * 0.08} fill={fill} stroke={stroke} strokeWidth={sw} />
        <circle cx={w * 0.15} cy={h * 0.94} r={Math.min(w, h) * 0.05} fill={fill} stroke={stroke} strokeWidth={sw} />
      </g>
    )
  }
];

interface OfficeShapesGalleryProps {
  onSelectShape: (shape: ShapeDefinition) => void;
  onClose: () => void;
  anchorRect?: DOMRect | null;
}

export const OfficeShapesGallery: React.FC<OfficeShapesGalleryProps> = ({
  onSelectShape,
  onClose,
  anchorRect
}) => {
  const categories = Array.from(new Set(OFFICE_SHAPES.map(s => s.category)));

  let top = 135;
  let left = 200;
  if (anchorRect) {
    top = anchorRect.bottom + 2;
    left = Math.min(anchorRect.left, window.innerWidth - 340);
    left = Math.max(8, left);
  }

  return (
    <div
      className="office-shapes-popover"
      style={{
        position: 'fixed',
        top,
        left,
        backgroundColor: '#ffffff',
        border: '1px solid #d1d5db',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        width: 320,
        maxHeight: 380,
        overflowY: 'auto',
        zIndex: 9999,
        padding: 10,
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, paddingBottom: 4, borderBottom: '1px solid #edebe9' }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#323130' }}>Shapes Gallery</span>
        <button
          onClick={onClose}
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 14, color: '#605e5c', padding: '0 4px' }}
        >
          ✕
        </button>
      </div>

      {categories.map(cat => {
        const shapes = OFFICE_SHAPES.filter(s => s.category === cat);
        return (
          <div key={cat} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#605e5c', margin: '4px 0 6px 2px' }}>
              {cat}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {shapes.map(shape => (
                <button
                  key={shape.id}
                  onClick={() => {
                    onSelectShape(shape);
                    onClose();
                  }}
                  title={shape.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 36,
                    height: 36,
                    padding: 4,
                    border: '1px solid transparent',
                    borderRadius: 3,
                    background: 'transparent',
                    cursor: 'pointer',
                    transition: 'all 0.1s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#f3f3f3';
                    e.currentTarget.style.borderColor = '#c7e0f4';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  <svg width={24} height={24} viewBox="0 0 24 24" style={{ overflow: 'visible' }}>
                    {shape.renderSvg(24, 24, '#c7e0f4', '#0078d4', 1.2)}
                  </svg>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
