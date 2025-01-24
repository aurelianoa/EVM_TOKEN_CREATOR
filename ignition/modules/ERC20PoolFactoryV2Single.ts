import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { PaymentsLauncher } from "./marketplace/Payments";

export default buildModule("ERC20PoolFactoryV2SingleLauncher", (m) => {
    const serviceName = "ERC20PoolFactory";
    const router = networkName+"_router" as string;
    const factory = networkName+"_factory" as string;

    const { payments } = m.useModule(PaymentsLauncher);

    const ERC20PoolFactoryV2 = m.contract(
        "ERC20PoolFactoryV2",
        [
            m.getParameter(router),
            m.getParameter(factory),
            payments,
            serviceName
        ]
    );
    const router2 = networkName+"_router2" as string;
    const factory2 = networkName+"_factory2" as string;

    const ERC20PoolFactoryV2_2 = m.contract(
        "ERC20PoolFactoryV2",
        [
            m.getParameter(router2),
            m.getParameter(factory2),
            payments,
            serviceName
        ],
        { id: "ERC20PoolFactoryV2_2"}
    );
    
    return { ERC20PoolFactoryV2, ERC20PoolFactoryV2_2 };
});