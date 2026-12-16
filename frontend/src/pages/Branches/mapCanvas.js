// Purpose: Paint the branches dot-matrix map onto canvases once, so zooming it costs only GPU compositing.
function dots(ctx, size, r, color) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 32;
  const t = tile.getContext("2d");
  t.fillStyle = color;
  t.arc(16, 16, (32 * r) / size, 0, Math.PI * 2);
  t.fill();
  const pattern = ctx.createPattern(tile, "repeat");
  pattern.setTransform(new DOMMatrix().scale(size / 32));
  return pattern;
}

function landFill(ctx, b) {
  const g = ctx.createLinearGradient(0, b.y0, 0, b.y1);
  g.addColorStop(0, "rgba(60,130,230,.20)");
  g.addColorStop(1, "rgba(30,80,170,.10)");
  return g;
}

function stroke(ctx, path, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.stroke(path);
}

function paint(ctx, path, style) {
  ctx.fillStyle = style;
  ctx.fill(path);
}

export function drawLand(ctx, geo, b) {
  const land = new Path2D(geo.WORLD_LAND);
  stroke(ctx, new Path2D(geo.WORLD_GRATICULE), "rgba(255,255,255,.055)", 0.45);
  paint(ctx, land, landFill(ctx, b));
  paint(ctx, land, dots(ctx, 3.2, 0.78, "rgba(150,205,255,.78)"));
  stroke(ctx, new Path2D(geo.WORLD_BORDERS), "rgba(140,200,255,.16)", 0.45);
  stroke(ctx, land, "rgba(140,200,255,.55)", 0.62);
}

export function drawRegion(ctx, geo, b, clip) {
  const land = new Path2D(geo.REGION_LAND);
  stroke(ctx, new Path2D(geo.WORLD_GRATICULE), "rgba(255,255,255,.055)", 0.45);
  paint(ctx, land, landFill(ctx, b));
  paint(ctx, land, dots(ctx, 0.62, 0.15, "rgba(150,205,255,.8)"));
  ctx.save();
  ctx.beginPath();
  ctx.rect(clip.x, clip.y, clip.w, clip.h);
  ctx.clip();
  stroke(ctx, new Path2D(geo.WORLD_BORDERS), "rgba(140,200,255,.22)", 0.18);
  stroke(ctx, land, "rgba(140,200,255,.6)", 0.24);
  ctx.restore();
}

export function drawCountry(ctx, d) {
  const path = new Path2D(d);
  paint(ctx, path, "rgba(72,162,255,.32)");
  stroke(ctx, path, "#9ed0ff", 0.85);
}

/* bounding box of an absolute M/L/Z path (what the map generator writes) */
export function boundsOf(d) {
  const n = d.match(/-?\d*\.?\d+/g).map(Number);
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (let i = 0; i + 1 < n.length; i += 2) {
    b.x0 = Math.min(b.x0, n[i] - 1);
    b.x1 = Math.max(b.x1, n[i] + 1);
    b.y0 = Math.min(b.y0, n[i + 1] - 1);
    b.y1 = Math.max(b.y1, n[i + 1] + 1);
  }
  return b;
}
