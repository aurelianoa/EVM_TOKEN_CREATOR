import { ethers } from "hardhat";
import { ethers as Ethers } from "ethers";
const receiverAddress = "0x47285056773aeE79166BD0A0c5c875E5ff73534f"; // Replace with your address
const contractAddress = "0x6120fA4b79AB3672322EE5bA8eD59d4303D0ff06";

async function main() {
    /// get the provider from ethers
    const contract = await ethers.getContractAt("Payments", contractAddress);
    const provider = new Ethers.JsonRpcProvider(process.env.BLAST_URL ??  "");
    try {
      const balance = await provider.getBalance(contractAddress);
      const balanceInEth = ethers.formatEther(balance);
      console.log(`Contract balance: ${balanceInEth} ETH`);
      const tx = await contract.withdrawAll(receiverAddress);
      console.log('Withdraw transaction hash:', tx.hash);
      return balanceInEth;
    } catch (error) {
      console.error("Error getting contract balance:", error);
      return null;
    }

}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});