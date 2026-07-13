import { useState, useEffect, useRef } from 'react';

const PRESET_DEVICES = [
  { name: 'iPhone 15 Pro Max', width: 430, height: 932, type: 'Phone' },
  { name: 'iPhone SE', width: 320, height: 568, type: 'Phone' },
  { name: 'Samsung Galaxy S24 Ultra', width: 412, height: 915, type: 'Phone' },
  { name: 'Google Pixel 9 Pro', width: 412, height: 960, type: 'Phone' },
  { name: 'Galaxy Z Fold 6 (Open)', width: 802, height: 932, type: 'Tablet' },
  { name: 'iPad Pro 12.9', width: 1024, height: 1366, type: 'Tablet' },
  { name: 'iPad Air', width: 820, height: 1180, type: 'Tablet' },
  { name: 'MacBook Air', width: 1280, height: 800, type: 'Laptop' },
  { name: 'Desktop FHD', width: 1920, height: 1080, type: 'Desktop' },
  { name: 'Desktop 4K', width: 2560, height: 1440, type: 'Desktop' }
];

const DEFAULT_VISIBLE_DEVICES = ['iPhone 15 Pro Max', 'Samsung Galaxy S24 Ultra', 'iPad Pro 12.9', 'MacBook Air', 'Desktop FHD'];

function App() {
  const [input_url, set_input_url] = useState(() => localStorage.getItem('tester_default_url') || 'https://wikipedia.org');
  const [active_url, set_active_url] = useState(() => localStorage.getItem('tester_default_url') || 'https://wikipedia.org');
  const [view_mode, set_view_mode] = useState('grid'); // 'grid' | 'custom'
  const [orientation, set_orientation] = useState('portrait'); // 'portrait' | 'landscape'
  const [zoom_level, set_zoom_level] = useState(0.85); // 0.5 to 1.5
  
  // Custom Resizable states
  const [custom_width, set_custom_width] = useState(800);
  const [custom_height, set_custom_height] = useState(600);
  const [custom_device_name, set_custom_device_name] = useState('Desktop FHD');
  const [is_resizing, set_is_resizing] = useState(false);
  const resize_direction = useRef('');
  const start_mouse_pos = useRef({ x: 0, y: 0 });
  const start_dims = useRef({ w: 0, h: 0 });

  // Grid view visible devices
  const [visible_devices, set_visible_devices] = useState(DEFAULT_VISIBLE_DEVICES);

  const iframe_refs = useRef([]);

  function ToggleDeviceVisibility(name) {
    set_visible_devices(prev => {
      if (prev.includes(name)) {
        if (prev.length <= 1) return prev; // Keep at least one device
        return prev.filter(d => d !== name);
      }
      return [...prev, name];
    });
  }

  function HandleSnapPreset(e) {
    const device_name = e.target.value;
    const device = PRESET_DEVICES.find(d => d.name === device_name);
    if (device) {
      set_custom_device_name(device.name);
      const w = orientation === 'portrait' ? device.width : device.height;
      const h = orientation === 'portrait' ? device.height : device.width;
      set_custom_width(w);
      set_custom_height(h);
    }
  }

  function HandleUrlChange(e) {
    set_input_url(e.target.value);
  }

  function HandleUrlSubmit(e) {
    e.preventDefault();
    let target_url = input_url.trim();
    if (!/^https?:\/\//i.test(target_url)) {
      target_url = 'https://' + target_url;
    }
    set_input_url(target_url);
    set_active_url(target_url);
    localStorage.setItem('tester_default_url', target_url);
  }

  function ToggleOrientation() {
    set_orientation(orientation === 'portrait' ? 'landscape' : 'portrait');
  }

  function HandleZoomChange(e) {
    set_zoom_level(parseFloat(e.target.value));
  }

  function RefreshIframes() {
    // Force reload on all iframes
    const current_url = active_url;
    set_active_url('');
    setTimeout(() => {
      set_active_url(current_url);
    }, 50);
  }

  // Resizing mouse events
  function StartResizing(e, direction) {
    e.preventDefault();
    set_is_resizing(true);
    resize_direction.current = direction;
    start_mouse_pos.current = { x: e.clientX, y: e.clientY };
    start_dims.current = { w: custom_width, h: custom_height };
  }

  useEffect(() => {
    function HandleMouseMove(e) {
      if (!is_resizing) return;
      
      // Calculate delta divided by zoom level to match actual pixel dragging size
      const delta_x = (e.clientX - start_mouse_pos.current.x) / zoom_level;
      const delta_y = (e.clientY - start_mouse_pos.current.y) / zoom_level;

      if (resize_direction.current === 'e' || resize_direction.current === 'se') {
        const new_w = Math.max(280, Math.min(2560, start_dims.current.w + delta_x));
        set_custom_width(Math.round(new_w));
      }
      if (resize_direction.current === 's' || resize_direction.current === 'se') {
        const new_h = Math.max(200, Math.min(1600, start_dims.current.h + delta_y));
        set_custom_height(Math.round(new_h));
      }
    }

    function HandleMouseUp() {
      if (is_resizing) {
        set_is_resizing(false);
      }
    }

    if (is_resizing) {
      window.addEventListener('mousemove', HandleMouseMove);
      window.addEventListener('mouseup', HandleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', HandleMouseMove);
      window.removeEventListener('mouseup', HandleMouseUp);
    };
  }, [is_resizing, zoom_level]);

  // Construct Proxy URL
  const proxy_base_url = 'http://localhost:3001/proxy';

  return (
    <div className="app-container">
      <header className="control-header">
        <div className="logo-section">
          <div className="logo-badge">R</div>
          <div>
            <h1 className="logo-title">ResponsiveTester</h1>
          </div>
        </div>

        <form onSubmit={HandleUrlSubmit} className="url-control-form">
          <input
            type="text"
            className="url-input"
            value={input_url}
            onChange={HandleUrlChange}
            placeholder="Enter URL to test (e.g. wikipedia.org)"
          />
          <button type="submit" className="url-btn">
            Load
          </button>
        </form>

        <div className="settings-bar">
          <div className="toggle-group">
            <button
              className={`toggle-btn ${view_mode === 'grid' ? 'active' : ''}`}
              onClick={() => set_view_mode('grid')}
            >
              Devices Grid
            </button>
            <button
              className={`toggle-btn ${view_mode === 'custom' ? 'active' : ''}`}
              onClick={() => set_view_mode('custom')}
            >
              Resizable Viewport
            </button>
          </div>

          <button
            className="icon-btn"
            title="Toggle Orientation (Portrait / Landscape)"
            onClick={ToggleOrientation}
          >
            🔄
          </button>

          <button
            className="icon-btn"
            title="Refresh All Viewports"
            onClick={RefreshIframes}
          >
            🔁
          </button>

          <select
            className="select-control"
            value={zoom_level}
            onChange={HandleZoomChange}
          >
            <option value="0.5">50% Zoom</option>
            <option value="0.7">70% Zoom</option>
            <option value="0.85">85% Zoom</option>
            <option value="1">100% Zoom</option>
            <option value="1.2">120% Zoom</option>
            <option value="1.5">150% Zoom</option>
          </select>
        </div>
      </header>

      <div className="sub-control-bar">
        {view_mode === 'grid' ? (
          <div className="device-selectors">
            <span className="selector-title">Devices:</span>
            {PRESET_DEVICES.map(d => (
              <label key={d.name} className="device-checkbox-label">
                <input
                  type="checkbox"
                  checked={visible_devices.includes(d.name)}
                  onChange={() => ToggleDeviceVisibility(d.name)}
                />
                <span className="checkbox-text">{d.name}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="preset-selector-container">
            <span className="selector-title">Device Profile (UA Spoofing):</span>
            <select
              className="select-control"
              value={custom_device_name}
              onChange={HandleSnapPreset}
            >
              {PRESET_DEVICES.map(d => (
                <option key={d.name} value={d.name}>
                  {d.name} ({orientation === 'portrait' ? d.width : d.height} × {orientation === 'portrait' ? d.height : d.width})
                </option>
              ))}
            </select>
            <span className="current-ua-info">Spoofing: {custom_device_name}</span>
          </div>
        )}
      </div>

      <main className="tester-workspace">
        {view_mode === 'grid' ? (
          <div className="devices-grid">
            {PRESET_DEVICES.filter(device => visible_devices.includes(device.name)).map((device, index) => {
              const display_width = orientation === 'portrait' ? device.width : device.height;
              const display_height = orientation === 'portrait' ? device.height : device.width;
              const device_iframe_src = active_url ? `${proxy_base_url}?url=${encodeURIComponent(active_url)}&device=${encodeURIComponent(device.name)}` : 'about:blank';
              
              return (
                <div key={index} className="device-card">
                  <div className="device-header">
                    <div className="device-info">
                      <span className="device-name">{device.name}</span>
                      <span className="device-dims">{display_width} × {display_height}</span>
                    </div>
                  </div>
                  <div
                    className="iframe-wrapper"
                    style={{
                      width: `${display_width}px`,
                      height: `${display_height}px`,
                      transform: `scale(${zoom_level})`,
                      transformOrigin: 'top left',
                      marginBottom: `calc(${display_height}px * (${zoom_level} - 1))`
                    }}
                  >
                    {active_url && (
                      <iframe
                        src={device_iframe_src}
                        className="iframe-element"
                        title={device.name}
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="custom-mode-container">
            <div
              className={`resizable-viewport ${is_resizing ? 'active-resizing' : ''}`}
              style={{
                width: `${custom_width}px`,
                height: `${custom_height}px`,
                transform: `scale(${zoom_level})`,
                transformOrigin: 'center center'
              }}
            >
              <div className="ruler ruler-x" />
              <div className="ruler ruler-y" />
              
              <div className="resizer-info-badge">
                {custom_width} × {custom_height}
              </div>

              {active_url && (
                <iframe
                  src={active_url ? `${proxy_base_url}?url=${encodeURIComponent(active_url)}&device=${encodeURIComponent(custom_device_name)}` : 'about:blank'}
                  className="iframe-element"
                  title="Custom Resizable Preview"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
              )}

              {/* Resize Handles */}
              <div
                className="resize-handle resize-handle-e"
                onMouseDown={(e) => StartResizing(e, 'e')}
              />
              <div
                className="resize-handle resize-handle-s"
                onMouseDown={(e) => StartResizing(e, 's')}
              />
              <div
                className="resize-handle resize-handle-se"
                onMouseDown={(e) => StartResizing(e, 'se')}
              />
            </div>
          </div>
        )}

        <div className="proxy-disclaimer">
          <span className="proxy-dot" />
          <span>Local CORS Proxy Active (Port 3001)</span>
        </div>
      </main>
    </div>
  );
}

export default App;
