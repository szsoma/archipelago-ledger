import { PORTS, PORTS_BY_ID, ROUTES, type PortId } from '@archipelago/content';
import { Application, Container, Graphics, Text } from 'pixi.js';

export interface MapScene {
  destroy(): void;
}

export async function createMapScene(
  host: HTMLElement,
  discoveredPortIds: readonly PortId[],
  onSelectPort: (portId: PortId) => void,
): Promise<MapScene> {
  const app = new Application();
  await app.init({
    antialias: false,
    autoDensity: true,
    background: '#10283b',
    resolution: Math.min(window.devicePixelRatio, 2),
    resizeTo: host,
  });
  app.canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(app.canvas);

  const world = new Container();
  app.stage.addChild(world);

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
    marker.eventMode = 'static';
    marker.cursor = 'pointer';
    marker.on('pointertap', () => onSelectPort(port.id));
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
    world.scale.set(app.screen.width / 800, app.screen.height / 500);
  };
  resize();
  app.renderer.on('resize', resize);

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      app.renderer.off('resize', resize);
      app.destroy(
        { removeView: true },
        { children: true, texture: false, textureSource: false },
      );
    },
  };
}
