export interface MapCameraCall {
  method: 'easeTo' | 'jumpTo' | 'fitBounds';
  bounds?: unknown;
  options: Record<string, unknown>;
}

export interface MapLibreMockController {
  cameraCalls: MapCameraCall[];
  workerUrl: string | null;
  triggerCanvasClick: (event?: {
    originalEvent?: { target?: EventTarget | null };
  }) => void;
  reset: () => void;
}

export function createMapLibreMock() {
  const cameraCalls: MapCameraCall[] = [];
  const listeners = new Map<string, Set<(event: unknown) => void>>();
  let workerUrl: string | null = null;

  class MockMarker {
    private el: HTMLElement;

    constructor(options?: { element?: HTMLElement }) {
      this.el = options?.element ?? document.createElement('div');
    }

    setLngLat() {
      return this;
    }

    addTo(map: MockMap) {
      map.container.appendChild(this.el);
      return this;
    }

    remove() {
      this.el.remove();
      return this;
    }
  }

  class MockMap {
    container: HTMLElement;

    constructor(options: { container: HTMLElement }) {
      this.container = options.container;
    }

    on(event: string, listener: (payload: unknown) => void) {
      let bucket = listeners.get(event);
      if (!bucket) {
        bucket = new Set();
        listeners.set(event, bucket);
      }
      bucket.add(listener);
      return this;
    }

    off(event: string, listener: (payload: unknown) => void) {
      listeners.get(event)?.delete(listener);
      return this;
    }

    addControl() {
      return this;
    }

    getZoom() {
      return 10.2;
    }

    fitBounds(bounds: unknown, options: Record<string, unknown> = {}) {
      cameraCalls.push({ method: 'fitBounds', bounds, options });
      return this;
    }

    easeTo(options: Record<string, unknown> = {}) {
      cameraCalls.push({ method: 'easeTo', options });
      return this;
    }

    jumpTo(options: Record<string, unknown> = {}) {
      cameraCalls.push({ method: 'jumpTo', options });
      return this;
    }

    getStyle() {
      return { layers: [] };
    }

    setPaintProperty() {
      return this;
    }

    remove() {
      listeners.clear();
      this.container.innerHTML = '';
    }
  }

  class MockNavigationControl {}
  class MockAttributionControl {}

  const controller: MapLibreMockController = {
    cameraCalls,
    get workerUrl() {
      return workerUrl;
    },
    triggerCanvasClick(event = {}) {
      const clickListeners = listeners.get('click');
      if (!clickListeners) {
        return;
      }
      for (const listener of clickListeners) {
        listener(event);
      }
    },
    reset() {
      cameraCalls.length = 0;
      listeners.clear();
      workerUrl = null;
    },
  };

  return {
    Map: MockMap,
    Marker: MockMarker,
    NavigationControl: MockNavigationControl,
    AttributionControl: MockAttributionControl,
    getVersion: () => '6.23.1',
    setWorkerUrl: (url: string) => {
      workerUrl = url;
    },
    __mockController: controller,
  };
}
