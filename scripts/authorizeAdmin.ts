import { ethers } from "hardhat";
import { Payments } from "../typechain-types";
let contractAddress = "0xD5765b5d565227A27dD7C96B32b2600958c9cE9c";
let authorizeAddress = "0xa3F52F379f65Db60A27169a2cc35DFDA1df83585";
let payments: Payments;

async function main() {
    const paymentsFacotry = await ethers.getContractFactory("Payments");
    payments = paymentsFacotry.attach(contractAddress) as Payments;
    
    const tx = await payments.setAuthorizedAdmin(authorizeAddress, true);
    console.log('Authorized tx', tx);

   //const isAuthorized = await payments.getAuthorizedAdmin(authorizeAddress);
   //console.log('Is authorized', isAuthorized);
   //const owner = await payments.getOwner();

}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});