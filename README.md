# Blanket Run

Use Node.js 22 or newer. Run npm start and open http://127.0.0.1:3000. No dependencies are required locally. Run npm test for inventory and authentication tests. The demo starts with fictional locations and saves changes in board.json. Run one local server process per workspace.

Claim a pickup by selecting a collection point, shelter, item, quantity and volunteer. Mark it picked up when it leaves, then deliver it. Available stock and open needs exclude reservations. Edit a shelter to set outstanding demand including reservations. If demand drops below reservations, release uncollected bundles or physically return collected bundles before confirming their return. Reclaim a smaller quantity if needed.

The browser polls every four seconds. Each change checks the board revision. Reopen a stale form and retry. The Lambda uses a conditional DynamoDB write for the same guarantee across concurrent requests.

## Sign-in

Open http://127.0.0.1:3000 and choose Create account. For local testing use a unique test password and read the latest verification or reset code from local-inbox.txt. Local mode does not send email or establish real mailbox ownership. Use only on a trusted development computer. Accounts persist in users.json. Sessions expire after one hour or a server restart. Sign out on shared devices.

New accounts are volunteers. Volunteers can claim items and manage their own runs. Admins can edit needs and manage all runs, including older pickups without an owner. To enable a local admin, stop the existing server and run the following in PowerShell with the intended account email.

    $env:ADMIN_EMAIL="your-test-email@example.com"
    npm start

## AWS setup

Use an authenticated AWS CLI session and run sam build and sam deploy --guided. Set Amplify Hosting build variables API_URL, CLIENT_ID and REGION from stack outputs Endpoint, ClientId and Region. Connect the repository and build with amplify.yml. The cloud board and accounts are separate from local data. Use Create account and confirm the email, then add the intended administrator to the Admins group in the Cognito user pool. Sign out and back in after changing groups.

Public registration allows any verified user to join and see the shared board. Restrict registration if membership should be private. Browser tokens are held in sessionStorage. Sign-out clears this tab and requests Cognito global sign-out. Previously issued ID tokens may still pass API Gateway validation until expiration (one hour). Use a dedicated email service configuration for production volumes. AWS resources can incur charges. The single DynamoDB board has a 400 KB limit including delivery history.

