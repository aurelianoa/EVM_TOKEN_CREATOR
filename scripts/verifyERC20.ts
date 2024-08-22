import * as dotenv from "dotenv";
import { Etherscan } from "@nomicfoundation/hardhat-verify/etherscan";
import { ethers } from "hardhat";
import { sleep } from "@nomicfoundation/hardhat-verify/internal/utilities";

dotenv.config();
const etherscaApiUrl = "https://api-sepolia.etherscan.io/api";
const etherscanBrowserUrl = "https://sepolia.etherscan.io";
const etherscanApiKey = process.env.ETHERSCAN_API_KEY ?? "";
//const contractSource = "../built-contracts/ERC20TemplateV1Mini.json"; //"../artifacts/build-info/a19deff3ac395b836c7c96f9aea95659.json";
const tokenMultisenderAddressString = "0xBB8a1890C1d341a17a3C1f5E45a34bD198d50eda";
const poolFactoryAddressString = "0x2A5DCb1Ac0369107409512696e0b407176985aC4";
const nonFungiblePositionManagerAddressString = "0x1238536071E1c677A632429e3655c799b22cDA52";

const contractInfo = require("../artifacts/build-info/f298c3b7625a726912f4b1824e977ef2.json");
const contractCode = require("../built-contracts/ERC20TemplateV2Mini.json")

/// TOKEN INFO

const token =  {
    address: "0xAaE657824d41c0b2ad6aBe942256CbEA2F266697",
    name: "TEST FULL",
    symbol: "TSTF",
    creator: "0x6b4707c809dD7ae529a8527c0B1E4447bF80bEE8",
    taxReceiver: "0x6b4707c809dD7ae529a8527c0B1E4447bF80bEE8",
    antiBot: "0xC3FE42471E610f4e80103e036A4cA441860b1E6e",
    antiWhale: "0xbcBdb70395295968b1c6C505ad9edF0DA3F683B9",
    initialSupply: 1000000n,
    tax:10n,
    isAirdrop:true,
}
async function main() {
    const instance = new Etherscan(
    etherscanApiKey, // Etherscan API key
    etherscaApiUrl, // Etherscan API URL
    etherscanBrowserUrl // Etherscan browser URL
    );

    const abiCoder  = ethers.AbiCoder.defaultAbiCoder();

    const encocedParams = abiCoder.encode([
        "string", 
        "string",
        "address",
        "address",
        "address",
        "address",
        "uint256",
        "uint256",
        "bool",
        "address[]"
    ], [
        token.name,
        token.symbol, 
        token.creator,
        token.taxReceiver,
        token.antiBot,
        token.antiWhale,
        token.initialSupply,
        token.tax,
        token.isAirdrop,
        [
            tokenMultisenderAddressString,
            poolFactoryAddressString,
            nonFungiblePositionManagerAddressString
        ]
    ]).slice(2);
    //console.log('encocedParams', encocedParams);
    //console.log('sourceCode', sourceCode.input);
    console.log('sourceCode.solcLongVersion', contractInfo.solcLongVersion);
    
    const verified = await instance.isVerified(token.address);
    //console.log('is verified', verified);
    if (!verified) {
        const { message: guid } = await instance.verify(
            // Contract address
            token.address,
            // Contract source code
            JSON.stringify(contractCode), ///'{"language":"Solidity","sources":{"contracts/Sample.sol":{"content":"// SPDX-Lic..."}},"settings":{ ... }}',
            // Contract name
            "contracts/tokens/ERC20/ERC20Template.sol:ERC20Template",//"contracts/Sample.sol:MyContract",
            // Compiler version
            "v"+contractInfo.solcLongVersion,//"v0.8.19+commit.7dd6d404",
            // Encoded constructor arguments
            encocedParams ///"0000000000000000000000000000000000000000000000000000000000000032"
        );

        console.log(`Verification guid: ${guid}`);

        await sleep(1000);
        const verificationStatus = await instance.getVerificationStatus(guid);

        if (verificationStatus.isSuccess()) {
            const contractURL = instance.getContractUrl(token.address);
            console.log(
                `Successfully verified contract "ERC20Template" on Etherscan: ${contractURL}`
            );
        } else {
            console.error(
                `Failed to verify contract "ERC20Template" on Etherscan: ${verificationStatus.message}`
            );
        }
    }
    
    
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});