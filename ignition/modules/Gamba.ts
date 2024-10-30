import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ERC20TokenFactoryLauncher } from "./services/ERC20TokenFactory";
import { ERC20TokenFactoryDistributorLauncher } from "./services/ERC20TokenFactoryDistributor";
import { ERC20AntiBotLauncher } from "./services/ERC20AntiBot";
import { ERC20AntiWhaleLauncher } from "./services/ERC20AntiWhale";
import { ERC20TokenMultiSenderLauncher } from "./services/ERC20TokenMultiSender";
import { ERC20PoolFactoryLauncher } from "./services/ERC20PoolFactory";

export default buildModule("Gamba", (m) => {
    const { ERC20TokenFactory } = m.useModule(ERC20TokenFactoryLauncher);
    const { ERC20TokenFactoryDistributor } = m.useModule(ERC20TokenFactoryDistributorLauncher);
    const { ERC20AntiBot } = m.useModule(ERC20AntiBotLauncher);
    const { ERC20AntiWhale } = m.useModule(ERC20AntiWhaleLauncher);
    const { ERC20TokenMultiSender } = m.useModule(ERC20TokenMultiSenderLauncher);
    const { ERC20PoolFactory } = m.useModule(ERC20PoolFactoryLauncher);

    return { ERC20TokenFactory, ERC20TokenFactoryDistributor, ERC20AntiBot, ERC20AntiWhale, ERC20TokenMultiSender, ERC20PoolFactory };
})