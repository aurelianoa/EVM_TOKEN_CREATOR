// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

abstract contract ArrayManager {
    /// Find in array
    /// @param tokens the array of tokens
    /// @param lookUp the token to look up
    /// @return the index of the token in the array
    function findInArray(uint256[] memory tokens, uint256 lookUp) internal pure returns(uint256) {
        uint256 i = 0;
        
        uint256 found_index = tokens.length; /// @notice set up out of bounds

        while (i < tokens.length) {
            if(tokens[i] == lookUp) {
                found_index = i;
                break;
            }
            unchecked { ++i; }
        }

        return found_index;
    }

    /// Is in Array
    /// @param tokens the array of tokens
    /// @param lookUp the tokens to look up
    /// @return true if the token is in the array
    function isInArray(uint256[] memory tokens, uint256 lookUp) internal pure returns (bool) {
        return findInArray(tokens, lookUp) < tokens.length;
    }

    /// Remove from array
    /// @param tokens the array of tokens
    /// @param index the index of the address to be removed
    function removeFromArray(uint256[] storage tokens, uint256 index) internal {
        if(index > tokens.length) return;

        tokens[index] = tokens[tokens.length - 1];
        tokens.pop();
    }
}