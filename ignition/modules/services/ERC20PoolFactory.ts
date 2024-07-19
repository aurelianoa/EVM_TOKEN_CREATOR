import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { PaymentsLauncher } from "../marketplace/Payments";
const nonfungiblePositionManager =  '0xC36442b4a4522E871399CD717aBDD847Ab11FE88';

export const ERC20PoolFactoryLauncher = buildModule("ERC20PoolFactoryLauncher", (m) => {
    const serviceName = "ERC20PoolFactory";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);

    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, ethers.parseEther("0.001")]);
    m.call(payments, "setService", [serviceNameId, true]);
    const ERC20PoolFactory = m.contract("ERC20PoolFactory", [nonfungiblePositionManager, payments, serviceName]);
    
    return { ERC20PoolFactory };
});