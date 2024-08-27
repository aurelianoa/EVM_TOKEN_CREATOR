import { ethers } from "hardhat";
import { Payments } from "../typechain-types";
let contractAddress = "0xeE6017869F117aC037f8F4b213BA95442BC877b3";
let authorizeAddress = "git com";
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