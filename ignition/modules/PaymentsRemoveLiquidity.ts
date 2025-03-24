import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { PaymentsLauncher } from "./marketplace/Payments";
import { ethers } from "ethers";

export default buildModule("PaymentsRemoveLiquidityLauncher", (m) => {
    const serviceName = "RemoveLiquidityFee";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, m.getParameter(networkName)]);
    m.call(payments, "setService", [serviceNameId, true]);
    return { payments };
})