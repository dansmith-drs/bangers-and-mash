export function createMapLibreMock() {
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

    fitBounds() {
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

  return {
    Map: MockMap,
    Marker: MockMarker,
    NavigationControl: MockNavigationControl,
    AttributionControl: MockAttributionControl,
  };
}
