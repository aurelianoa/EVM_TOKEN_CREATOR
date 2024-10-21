import { ethers } from "hardhat";
import { Payments } from "../typechain-types";

let payments: Payments;

async function main() {
    const paymentsFacotry = await ethers.getContractFactory("Payments");
    payments = paymentsFacotry.attach("0x2C984279cFb2b44BB62aAb00d5B3dBCfd8486077") as Payments;
    const serviceName = "ERC20CreationFee";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
    const result = await payments.services(serviceNameId);
    console.log('Service Data', result);
    const price = result[1];
    console.log('Price', price);
    const priceHuman = ethers.formatUnits(price, 18);
    console.log('Price Human', priceHuman);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});