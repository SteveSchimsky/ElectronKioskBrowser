const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kiosk', {
  navigate: (url) => ipcRenderer.invoke('page:navigate', url),
  back: () => ipcRenderer.invoke('page:back'),
  forward: () => ipcRenderer.invoke('page:forward'),
  reload: () => ipcRenderer.invoke('page:reload'),
  home: () => ipcRenderer.invoke('page:home'),
  onState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('page:state', listener);
    return () => ipcRenderer.removeListener('page:state', listener);
  }
});
