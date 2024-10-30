import * as dotenv from "dotenv";
import { TronWeb } from "tronweb";
import artifacts from "../../artifacts/contracts/ERC20TokenFactory.sol/ERC20TokenFactory.json";
import parameters from "./parameters/shasta.json";
dotenv.config();

const fullNode = parameters.network.fullNode;
const solidityNode = parameters.network.solidityNode;
const eventServer = parameters.network.eventServer;
const privateKey = process.env.PRIVATE_KEY_TRON;
const indexer = parameters.contracts.Indexer;
const payments = parameters.contracts.Payments;

async function main() {
    const tronWeb = new TronWeb(fullNode, solidityNode, eventServer, privateKey);
    const contractABI = artifacts.abi;
    const contractBytecode = artifacts.bytecode;

    const serviceName = "ERC20CreationFee";

    const contract = await tronWeb.contract().new({
        abi: contractABI,
        bytecode: contractBytecode,
        feeLimit: 1000000000,
        callValue: 0,
        userFeePercentage: 30,
        originEnergyLimit: 10000000,
        parameters: [indexer, payments, serviceName],
      });
      const hexAddress = contract.address;
      const base58Address = tronWeb.address.fromHex(hexAddress as string);
      console.log('Contract deployed at address:');
      console.log('Hexadecimal: ', hexAddress);
      console.log('Base58Check: ', base58Address);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});