import { ethers } from "hardhat";
import { Payments } from "../typechain-types";
let contractAddress = "0x6120fA4b79AB3672322EE5bA8eD59d4303D0ff06";
let authorizeAddress = "0xa3F52F379f65Db60A27169a2cc35DFDA1df83585";
let payments: Payments;

async function main() {
    const paymentsFacotry = await ethers.getContractFactory("Payments");
    payments = paymentsFacotry.attach(contractAddress) as Payments;

    const tx = await payments.setAuthorizedAdmin(authorizeAddress, true);
    console.log('Authorized tx', tx);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});