export interface MapCameraCall {
  method: 'easeTo' | 'jumpTo' | 'fitBounds';
  options: Record<string, unknown>;
}

export interface MapLibreMockController {
  cameraCalls: MapCameraCall[];
  workerUrl: string | null;
  reset: () => void;
}

export function createMapLibreMock() {
  const cameraCalls: MapCameraCall[] = [];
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

    on() {
      return this;
    }

    addControl() {
      return this;
    }

    getZoom() {
      return 10.2;
    }

    fitBounds(_bounds: unknown, options: Record<string, unknown> = {}) {
      cameraCalls.push({ method: 'fitBounds', options });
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
    reset() {
      cameraCalls.length = 0;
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
