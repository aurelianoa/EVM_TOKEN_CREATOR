import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { PaymentsLauncher } from "../marketplace/Payments";

export const ERC20TokenMultiSenderLauncher = buildModule("ERC20TokenMultiSenderLauncher", (m) => {
    const serviceName = "ERC20TokenMultiSender";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);

    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, ethers.parseEther("0.0001")]);
    m.call(payments, "setService", [serviceNameId, true]);
    const ERC20TokenMultiSender = m.contract("ERC20TokenMultiSender", [payments, serviceName]);
    
    return { ERC20TokenMultiSender };
});