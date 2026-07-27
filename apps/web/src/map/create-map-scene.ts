import { PORTS, PORTS_BY_ID, ROUTES, type PortId } from '@archipelago/content';
import { CanvasRenderer, Container, Graphics, Text } from 'pixi.js';

export interface MapScene {
  destroy(): void;
}

export async function createMapScene(
  host: HTMLElement,
  discoveredPortIds: readonly PortId[],
  onSelectPort: (portId: PortId) => void,
): Promise<MapScene> {
  const renderer = new CanvasRenderer();
  await renderer.init({
    antialias: false,
    autoDensity: true,
    background: '#10283b',
    height: Math.max(host.clientHeight, 1),
    resolution: 1,
    width: Math.max(host.clientWidth, 1),
  });
  renderer.canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.canvas);

  const world = new Container();

  const water = new Graphics().rect(0, 0, 800, 500).fill({ color: 0x10283b });
  world.addChild(water);

  const routes = new Graphics();
  for (const route of ROUTES) {
    const from = PORTS_BY_ID[route.from];
    const to = PORTS_BY_ID[route.to];
    routes.moveTo(from.x * 800, from.y * 500).lineTo(to.x * 800, to.y * 500);
  }
  routes.stroke({ color: 0x5f8c99, width: 3, alpha: 0.75 });
  world.addChild(routes);

  for (const port of PORTS) {
    const discovered = discoveredPortIds.includes(port.id);
    const marker = new Graphics()
      .circle(0, 0, discovered ? 11 : 8)
      .fill({ color: discovered ? 0xd6a84f : 0xd8f0e8 })
      .stroke({ color: 0x071722, width: 3 });
    marker.position.set(port.x * 800, port.y * 500);
    world.addChild(marker);

    const label = new Text({
      text: port.name,
      style: {
        fill: discovered ? '#f4d9a6' : '#d8f0e8',
        fontFamily: 'system-ui',
        fontSize: 16,
        fontWeight: '600',
      },
    });
    label.position.set(port.x * 800 + 15, port.y * 500 - 10);
    world.addChild(label);
  }

  const resize = (): void => {
    renderer.resize(
      Math.max(host.clientWidth, 1),
      Math.max(host.clientHeight, 1),
      1,
    );
    world.scale.set(renderer.screen.width / 800, renderer.screen.height / 500);
    renderer.render(world);
  };
  resize();

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const selectNearestPort = (event: PointerEvent): void => {
    const bounds = renderer.canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    const nearest = PORTS.map((port) => ({
      port,
      distance: Math.hypot(port.x - x, port.y - y),
    })).sort((left, right) => left.distance - right.distance)[0];
    if (nearest && nearest.distance <= 0.08) onSelectPort(nearest.port.id);
  };
  renderer.canvas.addEventListener('pointerup', selectNearestPort);

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      resizeObserver.disconnect();
      renderer.canvas.removeEventListener('pointerup', selectNearestPort);
      world.destroy({ children: true, texture: false, textureSource: false });
      renderer.destroy({ removeView: true });
    },
  };
}
