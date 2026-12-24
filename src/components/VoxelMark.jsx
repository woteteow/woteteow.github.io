import React from 'react'

/** 3x3 pixel monogram used as the site's signature mark */
export function VoxelMark({ size = 26, className = '' }) {
  const cells = [1, 0, 1, 1, 1, 1, 0, 1, 0]
  const unit = size / 3
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 3 3"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {cells.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={i % 3}
            y={Math.floor(i / 3)}
            width="1"
            height="1"
            fill={i === 0 || i === 8 ? 'var(--accent)' : 'currentColor'}
          />
        ) : null
      )}
    </svg>
  )
}

/** Minimal pixel-icon set for capability cards */
export function PixelIcon({ type }) {
  const shapes = {
    grid: [1, 1, 0, 1, 1, 1, 0, 1, 1],
    spark: [0, 1, 0, 1, 1, 1, 0, 1, 0],
    cube: [1, 1, 1, 1, 0, 1, 1, 1, 1],
    wave: [0, 1, 0, 1, 1, 1, 1, 0, 1],
    frame: [1, 1, 1, 1, 0, 1, 1, 1, 1],
    layers: [1, 0, 0, 1, 1, 0, 1, 1, 1],
  }
  const cells = shapes[type] || shapes.grid
  return (
    <svg width="24" height="24" viewBox="0 0 3 3" shapeRendering="crispEdges" aria-hidden="true">
      {cells.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={i % 3}
            y={Math.floor(i / 3)}
            width="1"
            height="1"
            fill={i === 4 ? 'var(--accent)' : 'currentColor'}
          />
        ) : null
      )}
    </svg>
  )
}

/** Corner registration marks, reminiscent of voxel/block coordinates */
export function Corners() {
  return (
    <>
      <span className="corner corner--tl" />
      <span className="corner corner--tr" />
      <span className="corner corner--bl" />
      <span className="corner corner--br" />
    </>
  )
}
