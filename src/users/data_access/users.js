const uuidPromise = import("uuid");

const {
  CreateTableCommand,
  DynamoDBClient,
  PutItemCommand,
  QueryCommand,
} = require("@aws-sdk/client-dynamodb");
const { unmarshall } = require("@aws-sdk/util-dynamodb");

const ddb = new DynamoDBClient({ region: "us-east-1" });
const userTableName = "users";
const userEmailIndexName = "user-email";

function User(obj) {
  this.userId;
  this.email;

  for (var prop in obj) this[prop] = obj[prop];
}

async function createUserTable() {
  const email = "email";
  const userId = "userId";

  var params = {
    TableName: userTableName,
    AttributeDefinitions: [
      {
        AttributeName: email,
        AttributeType: "S",
      },
      {
        AttributeName: userId,
        AttributeType: "S",
      }
    ],
    KeySchema: [
      {
        AttributeName: userId,
        KeyType: "HASH",
      },
      {
        AttributeName: email,
        KeyType: "RANGE",
      }
    ],
    ProvisionedThroughput: {
      ReadCapacityUnits: 1,
      WriteCapacityUnits: 1,
    } 
  };

  try {
    const data = await ddb.send(new CreateTableCommand(params));
    console.log("Table Created", data);
  } catch (err) {
    console.log("Error", err);
  }
}

async function createNewUser(email) {
  var userId = (await uuidPromise).v4();
  var params = {
    TableName: userTableName,
    Item: {
      userId: { S: userId },
      email: { S: email },
      createdAt: { S: new Date().toISOString() },
    }
  };
  
  try {
		await ddb.send(new PutItemCommand(params));
		return { userId, email };
	} catch (err) {
		throw err;;
	}
}

async function findUserByUserId(queryUserId) {
  var params = {
    TableName: userTableName,
    ExpressionAttributeValues: {
      ":i": { S: queryUserId }
    },
    KeyConditionExpression: "userId = :i"
  };
  
  try {
		var data = await ddb.send(new QueryCommand(params));
		return unmarshall(data.Items[0]);
	} catch (err) {
		throw err;;
	}
}

async function findUserByEmail(scanEmail) {
  var params = {
    TableName: userTableName,
    IndexName: userEmailIndexName,
    ExpressionAttributeValues: {
      ":e": { S: scanEmail }
    },
    KeyConditionExpression: "email = :e"
  };
  
  
  try {
		var data = await ddb.send(new QueryCommand(params));
		return unmarshall(data.Items[0]);
	} catch (err) {
		throw err;;
	}
}

// async function main() {
//   var result = await createNewUser("Test")
// 	// var result = await findUserByUserId("484f1fec-ba97-43ea-84de-9604b95016ce");
//   // var result = await findUserByEmail("Test");
//   console.log(result);
// }

// main();

module.exports = { User, createUserTable, createNewUser, findUserByUserId, findUserByEmail }