#4.16
-In this chapter, we install Playright. playright.dev
-Setup playright with a separate database for testing. Do not write any test yet. Just do setup and configuration.
-Show me the plan before run it and I'll accept or not.

-Remember we need to seed the test separate database with an admin user.

-Also, enable rate limiting only in production env, not in test.

#4.18
-create an agent
-write e2e test using Playwright

-move the testing instructions from claude.md into new e2e-test-writer.md

-use e2e-test-writer to write the tests for the login page

-In claude.md, add instructions for using e2e-test-writer.md to writing tests.

#4.19
- Write e2e test for authentication system. Cover all sceneraios and edge cases

Take a look package json and check which test are generated, usually will be:
"test:e2e","test:e2e:ui","test:e2e:headed"

If these test are not there asked IA to do that. Then open a new terminal and run:
$bun run test:e2e

Then you can use npx playwright show-report

Test also:
bun run test:e2e:ui

#4.20
- The test-results directory is created on root and it needs to be created under e2e

#5.2
- Build the user list feature, both client and server (frontend and backend). This new feature needs to be accessible only to admin users.

#5.3
- We don't want to use fetch to call api routes. We will use axios. Then replace fetch with axios.
- Use tanstack query
- Add instructions to use axios and tanstack query.

#5.4
- Replace the "Loading..." message with skeletons
- Add a link to homepage on the app name navbar

# 5.5 
- Write components test for the user list page using react testing library.
- Extract renderWithQuery and put it into a separate module
- Run all components tests
- Add a command to client package.json for running components tests
- Update agents.md and add instructions for writing and executing components tests

# 5.6
- Clear the content
- Switch to plan mode. 
- Add the ability to create new users. Add a button above the user list for creating news user, when cliked, show a modal with 3 input fields:name, email and password. Ensure the form is valid. Rules are, the name field: min 3 chars, email: valid email, password:min 8 chars. When the form is submitted, create the user in the base and hide the modal.
- I note the email and password auto-populated by Chrome we need to prevent that.

# 5.7
- For the server /api/users endpoint, make use use zod for data validation, keep this info en claude.md
- Make sure name and password field are not empty or just spaces.
- When adding an user set the role to agent.
- Make sure the role is an enum and not hardcoded.
- Try/Catch is endpoint is not necesassary in express 5. It's automatically handle rejected promises. Make sure we don't use and clean the code where it is used and metion in claude.md
- Move all user related endpoint to a separate module

# 5.8
- use react hook form and zod for adding a new user. Mention this in AGENTS.md. 
- createUserSchema already exist on the server. Extract that into a separate module in a package named 'core' and reference it in both client and server. Update AGENTS.md and add instrutions for defining zod schemas in the 'core' package and referencing them into both client and server. 
- Extract the user form from userspage and put it into a separate module
- Extract the users table and put it a separate module.

 #5.9
 - Write unit test for the user page to make sure that when the button is cleid dialog is show. And that is gets hidden when we click outside or press the esc button. 
 - Write the unit test for the create user form

#5.10 
- In plan mode, add the ability to edit user. In the user table, add an edit button with an icon to eadch row. When it clicked , show the user form in a dialog box populated with user data. If the password is provied, use it to chante the users password. Otherwise, don't change the password.

#5.11
- In server, check put endopint with /:id method. There are some errors that seem to similar and there are  duplicate in a few endpoints, could you refactor?

#5.12
- In client part, in the UsesPage.tsx, having 2 separate state variables for tracknig data is odd. Consolidate into one. We need also one dialog instance here.

#5.13
- Add the ability to delete users but using soft delete technique. But note admin cannot be delete. But when user attempt to delete show modal confirmation. Note when an user is delete, if it is login it must "logout" automatically at this moment (delete sessions)

#5.14
- Just code review

#5.15
- Write e2e test for the user managament. But only focus on happy path. Include test form all the crud operations.
- Run all e2e tests.
- Run manually bun run test:e2e
- Run unit tests
