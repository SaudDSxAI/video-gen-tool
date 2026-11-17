/* Every number shown on screen comes from here. Verified 10 Oct 2026 (see mcu/PLAN.md). */
export const specs = {
  uno: {
    name: "Arduino Uno R3", short: "Uno",
    chip: "ATmega328P (8-bit AVR)",
    clockMHz: 16, clock: "16 MHz",
    sram: "2 KB", sramKB: 2,
    flash: "32 KB", flashKB: 32,
    eeprom: "1 KB",
    digitalIO: 14, pwm: 6, analogIn: 6,
    logic: "5 V", wireless: "None",
    best: "Learning",
  },
  mega: {
    name: "Arduino Mega 2560", short: "Mega",
    chip: "ATmega2560",
    clockMHz: 16, clock: "16 MHz",
    sram: "8 KB", sramKB: 8,
    flash: "256 KB", flashKB: 256, // 8 KB used by bootloader
    eeprom: "4 KB",
    digitalIO: 54, analogIn: 16, uarts: 4,
    logic: "5 V", wireless: "None",
    best: "Many connections",
    // no PWM count: sources disagree (14 vs 15)
  },
  esp32: {
    name: "ESP32 (original)", short: "ESP32",
    cores: "Dual-core (most versions)", core: "Xtensa LX6",
    clockMHz: 240, clock: "Up to 240 MHz",
    sram: "520 KB", sramKB: 520,
    flash: "Varies by model",
    wifi: "Wi-Fi 2.4 GHz (802.11 b/g/n)",
    bluetooth: "Bluetooth Classic + BLE",
    logic: "3.3 V", wireless: "Wi-Fi + Bluetooth",
    note: "A family, not one chip",
    best: "Wi-Fi / Bluetooth / IoT",
  },
  pico2: {
    name: "Raspberry Pi Pico 2", short: "Pico 2",
    chip: "RP2350",
    cores: "Dual Arm Cortex-M33 or dual RISC-V",
    clockMHz: 150, clock: "Up to 150 MHz",
    sram: "520 KB", sramKB: 520,
    flash: "4 MB", flashKB: 4096,
    gpio: 26,
    programming: "C/C++ and MicroPython",
    logic: "3.3 V", wireless: "None (Pico 2 W adds it)",
    best: "Compact, no wireless",
    // no PWM count: sources disagree
  },
  stm32: {
    name: "STM32 family", short: "STM32",
    board: "Nucleo-64 development board",
    cores: "Arm Cortex-M0, M0+, M3, M4, M7, M33, M55 and more",
    clockMin: { mhz: 48, chip: "STM32C0" },
    clockMax: { mhz: 600, chip: "STM32H7" }, // fastest H7 lines (H7R/S); dual-core H7 = 480
    clock: "48 MHz (STM32C0) to 600 MHz (STM32H7)",
    sram: "Varies", flash: "Varies",
    logic: "Usually 3.3 V (check your chip)", wireless: "Varies",
    best: "Advanced control",
  },
} as const;
