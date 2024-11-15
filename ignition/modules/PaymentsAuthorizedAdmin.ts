import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { PaymentsLauncher } from "./marketplace/Payments";

export default buildModule("PaymentsAuthorizedAdminLauncher", (m) => {
    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "setAuthorizedAdmin", [m.getParameter("authorizedAdmin"), true]);
    return { payments };
})