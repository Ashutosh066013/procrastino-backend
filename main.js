const { app, BrowserWindow, Notification, ipcMain } = require("electron");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile("index.html");
}

// ✅ App ready
app.whenReady().then(() => {
  createWindow();

  app.setLoginItemSettings({
    openAtLogin: true
  });
});

// 🔔 System notification
function showNotification(title) {
  new Notification({
    title: "Task Reminder",
    body: title
  }).show();
}

// ✅ IPC for system notification
ipcMain.on("notify", (event, message) => {
  showNotification(message);
});

// ✅ IPC for popup window
let popupWindow = null;

ipcMain.on("notify-window", (event, message) => {

  if (popupWindow && !popupWindow.isDestroyed()) {
    return; // prevent multiple popups
  }

  popupWindow = new BrowserWindow({
    width: 400,
    height: 250,
    alwaysOnTop: true,
    resizable: false,
    frame: false,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      autoplayPolicy: "no-user-gesture-required"
    }
  });

  popupWindow.loadFile("popup.html");

  popupWindow.webContents.on("did-finish-load", () => {
    popupWindow.webContents.send("popup-data", message);
  });

  popupWindow.on("closed", () => {
    popupWindow = null;
  });
});