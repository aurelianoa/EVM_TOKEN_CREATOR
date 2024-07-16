import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export const PaymentsLauncher =  buildModule("PaymentsLauncher", (m) => {
    const payments = m.contract("Payments");
    return { payments };
  });