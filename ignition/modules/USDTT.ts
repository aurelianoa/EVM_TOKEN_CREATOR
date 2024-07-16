import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
export default buildModule("USDTT", (m) => {
    const USDTTContract = m.contract("USDT");
    return { USDTTContract };
});
