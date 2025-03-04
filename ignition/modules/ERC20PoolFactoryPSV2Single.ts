import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { PaymentsLauncher } from "./marketplace/Payments";
import { ethers } from "ethers";

export default buildModule("ERC20PoolFactoryPSV2SingleLauncher", (m) => {
    const serviceName = "ERC20PoolFactory";
    const router = networkName+"_psRouter" as string;
    const factory = networkName+"_psFactory" as string;

    const { payments } = m.useModule(PaymentsLauncher);

    const ERC20PoolFactoryPSV2 = m.contract(
        "ERC20PoolFactoryPSV2",
        [
            m.getParameter(router),
            m.getParameter(factory),
            payments,
            serviceName
        ],
        { id: "ERC20PoolFactoryPSV2_V2"}
    );

    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
    console.log("serviceNameId", serviceNameId);
    m.call(payments, "addService", [serviceNameId, m.getParameter(networkName)]);
    m.call(payments, "setService", [serviceNameId, true]);

    return { ERC20PoolFactoryPSV2 };
});