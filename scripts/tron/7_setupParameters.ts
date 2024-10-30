import * as dotenv from "dotenv";
import { TronWeb } from "tronweb";
import artifactsIndexer from "../../artifacts/contracts/marketplace/Indexer.sol/Indexer.json";
import artifactsPayments  from "../../artifacts/contracts/marketplace/Payments.sol/Payments.json";
import parameters from "./parameters/shasta.json";
import { ethers } from "ethers";
const config = 'AntiBot';
dotenv.config();

const fullNode = parameters.network.fullNode;
const solidityNode = parameters.network.solidityNode;
const eventServer = parameters.network.eventServer;
const privateKey = process.env.PRIVATE_KEY_TRON;
const indexer = parameters.contracts.Indexer;
const payments = parameters.contracts.Payments;

async function main() {
    const tronWeb = new TronWeb(fullNode, solidityNode, eventServer, privateKey);
    const contractABIIndexer = artifactsIndexer.abi;
    const contractBytecodeIndexer = artifactsIndexer.bytecode;

    const contractABIPayments = artifactsPayments.abi;
    const contractBytecodePayments = artifactsPayments.bytecode;
    const indexerContract = tronWeb.contract(contractABIIndexer,indexer);
    const paymentsContract = tronWeb.contract(contractABIPayments,payments);
    let serviceName = "";

    switch (config) {
        case 'AntiBot':
            serviceName = "ERC20AntiBot";
            const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
            const price = 0;
            const tx = await paymentsContract.addService(serviceNameId,price).send({
                feeLimit:100_000_000,
                callValue:0,
                tokenId:1000036,
                tokenValue:100,
                shouldPollResponse:true
              });
            let result = await tronWeb.trx.getTransaction(tx);
            console.log(result);
            break;
    }

}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});