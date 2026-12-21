import { assert } from "chai";
import { Connection, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { getAssociatedTokenAddressSync, NATIVE_MINT } from "@solana/spl-token";
import { getCreateTokenAccountInstructions } from "../src/utils/token";
import { getAirdropSplInstruction } from "../src/utils/genericTokenMint";

describe("trader token accounts", () => {
  const payer = Keypair.generate().publicKey;
  const wallet = Keypair.generate().publicKey;
  const [pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("trader")],
    SystemProgram.programId
  );

  for (const trader of [wallet, pda]) {
    const owner = trader === wallet ? "wallet" : "PDA";
    const expected = getAssociatedTokenAddressSync(NATIVE_MINT, trader, true);

    it(`looks up and creates the ${owner}'s ATA with a separate payer`, async () => {
      const connection = new Connection("http://localhost:8899");
      connection.getAccountInfo = async (address) => {
        assert.isTrue(address.equals(expected));
        return null;
      };
      const [ix] = await getCreateTokenAccountInstructions(
        connection,
        trader,
        payer,
        NATIVE_MINT
      );
      assert.isTrue(ix.keys[0].pubkey.equals(payer));
      assert.isTrue(ix.keys[0].isSigner);
      assert.isTrue(ix.keys[1].pubkey.equals(expected));
      assert.isTrue(ix.keys[2].pubkey.equals(trader));
    });

    it(`targets the same ${owner} ATA for a devnet airdrop`, () => {
      const ix = getAirdropSplInstruction(NATIVE_MINT, payer, trader, 1);
      assert.isTrue(ix.keys[2].pubkey.equals(expected));
    });
  }
});
