import { compare, hash } from "bcrypt";

export const hashh = async (plaintext: string, salt: number = Number(process.env.SALT_ROUNDS)) => {
    return hash(plaintext, salt);
}

export const comparee = async (plaintext: string, cipertext: string) => {
    return compare(plaintext, cipertext);
}