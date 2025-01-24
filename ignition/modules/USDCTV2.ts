import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
export default buildModule("USDCT", (m) => {
    const USDCTContract = m.contract("USDCV2");
    return { USDCTContract };
});
