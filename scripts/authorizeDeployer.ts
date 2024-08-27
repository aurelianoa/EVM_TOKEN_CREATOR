import { ethers } from "hardhat";
import { Payments } from "../typechain-types";
let contractAddress = "0xD5765b5d565227A27dD7C96B32b2600958c9cE9c";
let deployerAddress = "0x47285056773aeE79166BD0A0c5c875E5ff73534f";
let payments: Payments;

async function main() {
    const paymentsFacotry = await ethers.getContractFactory("Payments");
    payments = paymentsFacotry.attach(contractAddress) as Payments;

    const tx = await payments.setAuthorizedOperator(deployerAddress, true);
    console.log('Authorized tx', tx);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});