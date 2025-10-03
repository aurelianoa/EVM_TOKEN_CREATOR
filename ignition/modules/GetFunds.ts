import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { PaymentsLauncher } from "./marketplace/Payments";
const address = "0x47285056773aeE79166BD0A0c5c875E5ff73534f"; /// smithii deployer
export default buildModule("PaymentsSingleLauncher", (m) => {
    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "withdrawAll", [address]);
        
    return { payments };
});