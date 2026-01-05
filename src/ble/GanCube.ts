import { decodeGanMove, GanMove } from "./gan-protocol";

export type ConnectionStatus = "disconnected" | "pairing" | "connected" | "error";

export type GanCubeTelemetry = {
  batteryLevel: number | null;
  signalStrength: number | null;
};

export type GanCubeCallbacks = {
  onStatus: (status: ConnectionStatus, error?: string) => void;
  onMove: (move: GanMove) => void;
  onTelemetry: (telemetry: GanCubeTelemetry) => void;
};

const GAN_SERVICE = "0000fff0-0000-1000-8000-00805f9b34fb";
const GAN_MOVE_CHARACTERISTIC = "0000fff6-0000-1000-8000-00805f9b34fb";
const BATTERY_SERVICE = "battery_service";
const BATTERY_CHARACTERISTIC = "battery_level";

export class GanCubeBle {
  private device: BluetoothDevice | null = null;
  private server: BluetoothRemoteGATTServer | null = null;
  private callbacks: GanCubeCallbacks;
  private reconnectTimer: number | null = null;

  constructor(callbacks: GanCubeCallbacks) {
    this.callbacks = callbacks;
  }

  async connect(): Promise<void> {
    try {
      this.callbacks.onStatus("pairing");
      this.device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: "GAN" }],
        optionalServices: [GAN_SERVICE, BATTERY_SERVICE]
      });
      this.device.addEventListener("gattserverdisconnected", this.handleDisconnect);
      await this.openGatt();
    } catch (error) {
      this.callbacks.onStatus("error", (error as Error).message);
    }
  }

  async disconnect(): Promise<void> {
    this.clearReconnect();
    if (this.device && this.device.gatt?.connected) {
      this.device.gatt.disconnect();
    }
    this.callbacks.onStatus("disconnected");
  }

  async openGatt(): Promise<void> {
    if (!this.device?.gatt) {
      this.callbacks.onStatus("error", "No GATT server available.");
      return;
    }
    try {
      this.server = await this.device.gatt.connect();
      await this.startMoveNotifications();
      await this.readBattery();
      this.callbacks.onStatus("connected");
    } catch (error) {
      this.callbacks.onStatus("error", (error as Error).message);
    }
  }

  private handleDisconnect = (): void => {
    this.callbacks.onStatus("disconnected");
    this.scheduleReconnect();
  };

  private scheduleReconnect(): void {
    this.clearReconnect();
    this.reconnectTimer = window.setTimeout(() => {
      if (this.device) {
        this.openGatt();
      }
    }, 2000);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private async startMoveNotifications(): Promise<void> {
    if (!this.server) {
      return;
    }
    const service = await this.server.getPrimaryService(GAN_SERVICE);
    const characteristic = await service.getCharacteristic(GAN_MOVE_CHARACTERISTIC);
    await characteristic.startNotifications();
    characteristic.addEventListener("characteristicvaluechanged", (event) => {
      const target = event.target as BluetoothRemoteGATTCharacteristic;
      const value = target.value;
      if (!value) {
        return;
      }
      const move = decodeGanMove(value);
      if (move) {
        this.callbacks.onMove(move);
      }
    });
  }

  private async readBattery(): Promise<void> {
    if (!this.server) {
      return;
    }
    try {
      const service = await this.server.getPrimaryService(BATTERY_SERVICE);
      const characteristic = await service.getCharacteristic(BATTERY_CHARACTERISTIC);
      const value = await characteristic.readValue();
      const batteryLevel = value.getUint8(0);
      this.callbacks.onTelemetry({ batteryLevel, signalStrength: null });
    } catch {
      this.callbacks.onTelemetry({ batteryLevel: null, signalStrength: null });
    }
  }
}
