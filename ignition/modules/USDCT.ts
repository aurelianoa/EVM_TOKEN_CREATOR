import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
export default buildModule("USDCT", (m) => {
    const USDCTContract = m.contract("USDC");
    return { USDCTContract };
});
