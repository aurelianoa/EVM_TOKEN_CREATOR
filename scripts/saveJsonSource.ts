import * as fs from "fs";
const contractInfo = "../artifacts/build-info/f298c3b7625a726912f4b1824e977ef2.json";
const destination_folder = "./built-contracts";
const sourceCode = require(contractInfo);

async function main() {

    console.log(sourceCode.input);
    fs.writeFile(
        `${destination_folder}/ERC20TemplateV2.json`,
        JSON.stringify(sourceCode.input),
        function (err) {
            if (err) throw err;
        }
    );
    
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});