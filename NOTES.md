## How the transition to the new chat and realtime messages work?:

1. User sends the prompt => store it in the zustand store, then send the request
2. Electron app creates a new chat and attaches the message, triggers call to the AI server, but doesn't wait for the response, it just returns the chat id right away
3. React receives it and redirects to `chats/:id` page.
4. The page restore's user's prompt from the store and tells the electron's main process to start listening to the pocketbase's messages table and it wants realtime updates from it. So, react app is subscribed to electron and electron is subscribed to pocketbase. When users exit this page, it calls the electron app to stop watching the pocketbase database changes.
5. At the same time, it also triggers GET chat messages request to fetch the chat history and stores it in the zustand store
6. To mitigate race conditions and maintain the data integrity, the zustand store merges the messages in a map of messages by their IDs. The downside - we have to do manual sorting based on the creation time.
7. The chats can only have two participants (user and assistant) and while the assistant is generating the message, users cannot send new messages (which is reasonable for AI chats).

## Retrospective

I had limited time and absolutely no prior experience in Electron, PocketBase and zustand. Knowing this, I wanted to implement the most important feature (from my perspective) - realtime communication. And I wanted it to feel as close to real AI chats in terms of UX: seamless transition from the home page to the chat's page when you send your first prompt, the backend sending back the response asynchronously. Perhaps, if I just made simple POST request waiting for the full response, I wouldn't finish the PocketBase subcription requirement, but I would finish all of the others. This my biggest self-critique, though I am still happy how the app turned out. It securely authenticates and stores the auth token, it creates the chat seamlessly from the first user prompt, and it establishes a realtime connection with the electrons main process (which in turn listens for PocketBase's database changes), and it handles the AI server's response asynchronously, deals with the race conditions by merging the messages from SSE (realtime updates) and GET response (history of the chat). And, most importantly, I really enjoyed the challenge, tackling hard problems is one of my sources of fulfillment, and I learned a lot. Heck, I even created my very first web-based desktop app!

My thoughts regarding the requirements: I have spent ~70% time setting up electron and pocketbase, learning their SDKs and wiring up the frontend app, and only ~30% on the react land, which is a great test for the general software engineering skills, but if you wanted to know how the candidates do frontend related tasks, I would either presetup the desktop & backend, or ask for a web app, or increase the time limit. Thank you!
