import type {Verifier} from "../practice/practicum-verifier";
const entries=import.meta.glob("../../content/practicum-verifiers/*.json",{import:"default"});
export async function loadPracticumVerifier(courseId:string):Promise<Verifier|null>{
 const loader=entries[`../../content/practicum-verifiers/${courseId}.json`];
 return loader?await loader() as Verifier:null;
}
