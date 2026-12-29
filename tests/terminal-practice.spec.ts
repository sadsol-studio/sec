import { expect, test } from "@playwright/test";
import {
  createTerminalState, runTerminalCommand, terminalScore, terminalGoals,
  type TerminalState,
} from "../app/practice/terminal-model";

const SHELL=["pwd","mkdir sec-lab","cd sec-lab",'printf "study\\n" > README.txt',"ls","cat README.txt"];
const PIPELINE=["cat sample.log",'grep "^ok " sample.log > successful.log',"cat successful.log | wc -l > count.txt","cat count.txt"];
const GIT=["git init",'printf "first\\n" > README.md',"git add README.md","git diff --cached",'git commit -m "Initial note"',"git switch -c experiment",'printf "second\\n" > README.md',"git add README.md",'git commit -m "Update note"',"git log --oneline"];
function replay(state:TerminalState,commands:string[]){
  for(const command of commands){
    const result=runTerminalCommand(state,command);
    expect(result.success,command+": "+result.output).toBe(true);
    state=result.state;
  }
  return state;
}
test("all terminal learning paths verify actual filesystem and Git state",()=>{
  const shell=replay(createTerminalState("developer-tools-shell"),SHELL);
  expect(terminalScore(shell)).toEqual({passed:4,total:4});
  expect(shell.files["/home/student/sec-lab/README.txt"]).toEqual({kind:"file",text:"study\n"});
  const pipeline=replay(createTerminalState("developer-tools-pipeline"),PIPELINE);
  expect(terminalScore(pipeline)).toEqual({passed:4,total:4});
  expect(pipeline.files["/home/student/count.txt"]).toEqual({kind:"file",text:"3\n"});
  const git=replay(createTerminalState("developer-tools-git"),GIT);
  expect(terminalScore(git)).toEqual({passed:5,total:5});
  expect(git.repo?.branch).toBe("experiment");
  expect(git.repo?.commits).toHaveLength(2);
  expect(git.repo?.commits[1].parent).toBe(git.repo?.commits[0].id);
  expect(git.repo?.commits[0].files["README.md"]).toBe("first\n");
  expect(git.repo?.commits[1].files["README.md"]).toBe("second\n");
  const switched=replay(git,["git switch main"]);
  expect(switched.files["/home/student/README.md"]).toEqual({kind:"file",text:"first\n"});
  expect(runTerminalCommand(switched,"git status").output).toContain("working tree clean");
});

test("terminal rejects unsupported commands and does not grant completion for forged text",()=>{
  const initial=createTerminalState("developer-tools-pipeline");
  // All commands below are ordinary JS strings sent to the simulator, never a host shell.
  for(const command of ["unknown command","mkdir /outside","printf 'x' > /outside","echo a ; echo b","echo $(pwd)","echo 'unterminated","git init | wc -l","cat sample.log >> x","grep 'a.*b' sample.log","x".repeat(513)]){
    const result=runTerminalCommand(initial,command);
    expect(result.success,command).toBe(false);
    expect(result.state).toBe(initial);
  }
  const forged=replay(initial,['printf "ok load\\nok transform\\nok export\\n" > successful.log','printf "3\\n" > count.txt',"cat count.txt"]);
  expect(terminalGoals(initial.lesson).find(x=>x.id==="filter")?.check(forged)).toBe(false);
  expect(terminalGoals(initial.lesson).find(x=>x.id==="pipe")?.check(forged)).toBe(false);
  expect(terminalScore(forged).passed).toBeLessThan(terminalScore(forged).total);
});

test("quoted filenames, exact prefix filtering and staged diff behave predictably",()=>{
  let s=replay(createTerminalState("developer-tools-shell"),['mkdir -p "a folder/sub"','cd "a folder/sub"','printf "%s\\n" "quoted words" > "my file.txt"']);
  expect(runTerminalCommand(s,'cat "my file.txt"').output).toBe("quoted words\n");
  s=createTerminalState("developer-tools-pipeline");
  expect(runTerminalCommand(s,'grep "^ok " sample.log | wc -l').output).toBe("3\n");
  expect(runTerminalCommand(s,'grep -F "error parse" sample.log').output).toBe("error parse\n");
  const repo=replay(createTerminalState("developer-tools-git"),["git init",'printf "unit\\n" > note.txt']);
  expect(runTerminalCommand(repo,"git status").output).toContain("Untracked files:");
  expect(runTerminalCommand(repo,"git diff").output).toBe("");
  const staged=replay(repo,["git add note.txt"]);
  expect(runTerminalCommand(staged,"git diff --cached").output).toContain("+unit");
});

test("terminal lesson displays the simulator, verifies commands, provides hints and resets",async({page})=>{
  await page.goto("/en/courses/developer-tools/developer-tools-shell");
  const lab=page.getByRole("region",{name:"Terminal simulator practice"});
  await expect(lab).toBeVisible({timeout:10000});
  await lab.getByRole("button",{name:"Hint",exact:true}).first().click();
  await expect(lab.getByText("Enter pwd and read the path.")).toBeVisible();
  await lab.getByRole("button",{name:"Check objectives"}).click();
  await expect(lab.getByRole("status")).toContainText("Some objectives remain.");
  for(const command of SHELL){
    await lab.getByRole("textbox",{name:"Terminal command"}).fill(command);
    await lab.getByRole("button",{name:"Run",exact:true}).click();
  }
  await lab.getByRole("button",{name:"Check objectives"}).click();
  await expect(lab.getByRole("status")).toContainText("All objectives verified");
  await expect(lab.getByText("4/4 objectives")).toBeVisible();
  await expect(lab.getByText("Verified with hints",{exact:false})).toBeVisible();
  await lab.getByRole("button",{name:"Reset simulator"}).click();
  await expect(lab.getByText("0/4 objectives")).toBeVisible();
  await expect(lab.getByText("this attempt is assisted even after resetting",{exact:false})).toBeVisible();
  await expect(lab.getByRole("log")).not.toContainText("README.txt");
});
