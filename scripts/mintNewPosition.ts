import { ethers } from "hardhat";
import { ERC20PoolFactory } from "../typechain-types";

const poolAddress = "0x2A5DCb1Ac0369107409512696e0b407176985aC4";
const basetoken = "0x285EC4edeE00Cb11FB335CF96Dc875Bb6fc86938";
const quoteToken = "0x91a249852a27B95A122F6d019FA3AA96729A80d0";
const baseAmount = 1000n;
const quoteAmount = 1000n;
const projectId = "0x6e1bd95af9a3f16d5ac2ea938c711d3263b8e601e93fd2493450179163aff2f7";
const fee = 100;
const smithiiFee = 0.001;
let pool: ERC20PoolFactory;
async function main() {
    const poolFacotry = await ethers.getContractFactory("ERC20PoolFactory");
    pool = poolFacotry.attach(poolAddress) as ERC20PoolFactory;

    try {
        const tx = await pool.createAndMintNewPosition(
            basetoken,
            quoteToken,
            ethers.parseEther(`${baseAmount}`),
            ethers.parseEther(`${quoteAmount}`),
            fee,
            projectId,
            { value: ethers.parseEther(`${smithiiFee}`) }
        )

        console.log('my pool created', tx);
    } catch(e) {
        console.log(e);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});