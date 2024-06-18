import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { IndexerLauncher } from "../marketplace/Indexer";
import { PaymentsLauncher } from "../marketplace/Payments";

export default buildModule("ERC20TokenFactoryLauncher", (m) => {
    const serviceName = "ERC20CreationFee";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);

    const { indexer } = m.useModule(IndexerLauncher);
    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, ethers.parseEther("0.01")]);
    m.call(payments, "setService", [serviceNameId, true]);
    
    const ERC20TokenFactory = m.contract("ERC20TokenFactory", [indexer, payments, serviceName]);
    const ERC20TokenFactoryV2 = m.contract("ERC20TokenFactory", [indexer, payments, serviceName], {id: "ERC20TokenFactoryV2" });
    
    m.call(indexer, "setAuthorizedOperator", [ERC20TokenFactoryV2, true]);
    return { ERC20TokenFactory, ERC20TokenFactoryV2 };
});