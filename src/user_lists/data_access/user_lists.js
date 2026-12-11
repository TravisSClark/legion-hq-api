const uuidPromise = import("uuid");

const {
  CreateTableCommand,
  DeleteItemCommand,
  DynamoDBClient,
  PutItemCommand,
  QueryCommand,
  ScanCommand,
} = require("@aws-sdk/client-dynamodb");
const { marshall, unmarshall } = require("@aws-sdk/util-dynamodb");

const ddb = new DynamoDBClient({ region: "us-east-1" });
const marshallValue = (value) => marshall({ value }).value;

const userListTableName = "user_lists";
const userListUserIdIndexName = "user-id-lists";
const listId = "listId";
const userId = "userId";

function UserList(obj) {
  this.userId;
  this.listId;
  this.pointTotal = 0;
  this.numActivations = 0;
  this.faction = "";
  this.battleForce = "";
  this.mode = "";
  this.folder = ""
  this.title = "";
  this.units = [];
  this.commandCards = [];
  this.contingencies = [];
  this.primaryCards = [];
  this.secondaryCards = [];
  this.advantageCards = [];
  this.objectiveCards = [];
  this.deploymentCards = [];
  this.conditionCards = [];
  this.uniques = [];
  this.commanders = [];
  this.unitObjectStrings = [];
  this.unitCounts = {};
  this.createdAt = "";
  this.updatedAt = "";
  this.wins = 0;
  this.losses = 0;
  this.notes = "";
  this.choices = [];

  for (var prop in obj) this[prop] = obj[prop];
}

async function createUserListTable() {
	var params = {
		TableName: userListTableName,
		AttributeDefinitions: [
			{
			AttributeName: listId,
			AttributeType: "S",
			},
			{
			AttributeName: userId,
			AttributeType: "S",
			}
		],
		KeySchema: [
			{
			AttributeName: listId,
			KeyType: "HASH",
			},
			{
			AttributeName: userId,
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

async function putList(obj) {
	var list = new UserList(obj);
	var listId;
	var createdAt;
	if (list.listId) {
		listId = list.listId;
		createdAt = list.createdAt;
	} else {
		listId = (await uuidPromise).v4();
		createdAt = new Date().toISOString();
	}
	const updatedAt = new Date().toISOString();

	var params = {
		TableName: userListTableName,
		Item: {
			userId: { S: list.userId },
			listId: { S: listId },
			pointTotal: { N: list.pointTotal.toString() },
			numActivations: { N: list.numActivations.toString() },
			faction: { S: list.faction },
			battleForce: { S: list.battleForce },
			mode: { S: list.mode },
			folder: { S: list.folder },
			title: { S: list.title },
			units: marshallValue(list.units),
			commandCards: marshallValue(list.commandCards),
			contingencies: marshallValue(list.contingencies),
			primaryCards: marshallValue(list.primaryCards),
			secondaryCards: marshallValue(list.secondaryCards),
			advantageCards: marshallValue(list.advantageCards),
			objectiveCards: marshallValue(list.objectiveCards),
			deploymentCards: marshallValue(list.deploymentCards),
			conditionCards: marshallValue(list.conditionCards),
			uniques: marshallValue(list.uniques),
			commanders: marshallValue(list.commanders),
			unitObjectStrings: marshallValue(list.unitObjectStrings),
			unitCounts: marshallValue(list.unitCounts),
			createdAt: { S: createdAt },
			updatedAt: { S: updatedAt },
			wins: { S: list.wins.toString() },
			losses: { S: list.losses.toString() },
			notes: { S: list.notes },
			choices: marshallValue(list.choices),
		}
	};

	try {
		await ddb.send(new PutItemCommand(params));
		return { listId, createdAt, updatedAt };
	} catch (err) {
		throw err;;
	}
}

async function deleteList(deleteListId, deleteUserId) {
	var params = {
		TableName: userListTableName,
		Key: {
			listId: { S: deleteListId },
			userId: { S: deleteUserId }
		},
	};

	try {
		await ddb.send(new DeleteItemCommand(params));
		return deleteListId;
	} catch (err) {
		throw err;;
	}
}

async function findListsForUser(scanUserId) {
	var params = {
		TableName: userListTableName,
		ExpressionAttributeValues: {
			":u": { S: scanUserId }
		},
		FilterExpression: userId + " = :u"
	};

	try {
		let response = await ddb.send(new ScanCommand(params));
		let lists = response.Items
		while (response.LastEvaluatedKey) {
			params.ExclusiveStartKey = response.LastEvaluatedKey;
			response = await ddb.send(new ScanCommand(params));
			lists.push.apply(lists, response.Items);
		}
		let unmarshalledLists = lists.map( (item) => {
			return unmarshall(item);
		});
		return unmarshalledLists;
	} catch (err) {
		throw err;;
	}
}

async function findListsForUserQuery(queryUserId) {
	var params = {
		TableName: userListTableName,
		IndexName: userListUserIdIndexName,
		ExpressionAttributeValues: {
			":u": { S: queryUserId }
		},
		KeyConditionExpression: "userId = :u"
	};

	try {
		let response = await ddb.send(new QueryCommand(params));
		let lists = response.Items
		while (response.LastEvaluatedKey) {
			params.ExclusiveStartKey = response.LastEvaluatedKey;
			response = await ddb.send(new QueryCommand(params));
			lists.push.apply(lists, response.Items);
		}
		let unmarshalledLists = lists.map( (item) => {
			return unmarshall(item);
		});
		return unmarshalledLists;
	} catch (err) {
		throw err;;
	}
}

async function findList(queryListId) {
	var params = {
		TableName: userListTableName,
		ExpressionAttributeValues: {
			":l": { S: queryListId },
			
		},
		KeyConditionExpression: listId + " = :l"
	};
	
	try {
		let list = await ddb.send(new QueryCommand(params));
		return unmarshall(list.Items[0]);
	} catch (err) {
		throw err;;
	}
}

// var obj = {
// 		"units": [
// 			{
// 				"unitId": "qa",
// 				"count": 1,
// 				"hasUniques": true,
// 				"totalUnitCost": 110,
// 				"unitObjectString": "qacwrf",
// 				"upgradesEquipped": [
// 					"cw",
// 					"rf",
// 					null,
// 					null,
// 					null
// 				],
// 				"loadoutUpgrades": [],
// 				"additionalUpgradeSlots": [],
// 				"validationIssues": [],
// 				"upgradeInteractions": {}
// 			},
// 			{
// 				"unitId": "ax",
// 				"count": 1,
// 				"hasUniques": true,
// 				"totalUnitCost": 115,
// 				"unitObjectString": "axdgdc",
// 				"upgradesEquipped": [
// 					"dg",
// 					null,
// 					"dc"
// 				],
// 				"loadoutUpgrades": [],
// 				"additionalUpgradeSlots": [],
// 				"validationIssues": [],
// 				"upgradeInteractions": {}
// 			},
// 			{
// 				"unitId": "kx",
// 				"count": 1,
// 				"hasUniques": true,
// 				"totalUnitCost": 126,
// 				"unitObjectString": "kxlidhdpll",
// 				"upgradesEquipped": [
// 					"li",
// 					"dh",
// 					"dp",
// 					null,
// 					"ll",
// 					null
// 				],
// 				"loadoutUpgrades": [],
// 				"additionalUpgradeSlots": [],
// 				"validationIssues": [],
// 				"upgradeInteractions": {}
// 			},
// 			{
// 				"unitId": "px",
// 				"count": 2,
// 				"hasUniques": false,
// 				"totalUnitCost": 220,
// 				"unitObjectString": "pxqdli",
// 				"upgradesEquipped": [
// 					"qd",
// 					"li",
// 					null,
// 					null,
// 					null
// 				],
// 				"loadoutUpgrades": [],
// 				"additionalUpgradeSlots": [],
// 				"validationIssues": [],
// 				"upgradeInteractions": {}
// 			},
// 			{
// 				"unitId": "gx",
// 				"count": 3,
// 				"hasUniques": false,
// 				"totalUnitCost": 168,
// 				"unitObjectString": "gxiw",
// 				"upgradesEquipped": [
// 					"iw",
// 					null,
// 					null,
// 					null
// 				],
// 				"loadoutUpgrades": [],
// 				"additionalUpgradeSlots": [],
// 				"validationIssues": [],
// 				"upgradeInteractions": {}
// 			},
// 			{
// 				"unitId": "gx",
// 				"count": 1,
// 				"hasUniques": false,
// 				"totalUnitCost": 52,
// 				"unitObjectString": "gxog",
// 				"upgradesEquipped": [
// 					null,
// 					"og",
// 					null,
// 					null
// 				],
// 				"loadoutUpgrades": [],
// 				"additionalUpgradeSlots": [],
// 				"validationIssues": [],
// 				"upgradeInteractions": {}
// 			}
// 		],
// 		"commandCards": [
// 			"mg",
// 			"gf",
// 			"gg",
// 			"lo",
// 			"bq",
// 			"lp"
// 		],
// 		"contingencies": [],
// 		"objectiveCards": [
// 			"Ob",
// 			"Oc",
// 			"Od",
// 			"Of"
// 		],
// 		"deploymentCards": [
// 			"Da",
// 			"De",
// 			"Dm",
// 			"Db"
// 		],
// 		"conditionCards": [
// 			"Ca",
// 			"Cg",
// 			"Cf",
// 			"Ce"
// 		],
// 		"uniques": [
// 			"qa",
// 			"ax",
// 			"kx"
// 		],
// 		"commanders": [
// 			"Super Tactical Droid",
// 			"Bossk",
// 			"Cad Bane"
// 		],
// 		"unitObjectStrings": [
// 			"qacwrf",
// 			"axdgdc",
// 			"kxlidhdpll",
// 			"pxqdli",
// 			"gxiw",
// 			"gxog"
// 		],
// 		"title": "Double Bounty",
// 		"mode": "standard mode",
// 		"faction": "separatists",
// 		"pointTotal": 791,
// 		"battleForce": "",
// 		"unitCounts": {
// 			"commander": 1,
// 			"operative": 2,
// 			"corps": 4,
// 			"special": 2,
// 			"support": 0,
// 			"heavy": 0
// 		},
// 		"userId": "2cae5304-0998-4492-8cb7-4214901a341b",
// 		// "listId": "01af4c63-c259-406b-8101-ac0801a4c1f2",
// 		"createdAt": "2023-09-26T01:06:17.614Z",
// 		"updatedAt": "2024-06-03T02:23:44.663Z"
// }

// async function main() {
// 	// var result = await putList(obj);
// 	// deleteList("2277694e-d456-4056-a17e-d9a108c0f9b8", "2cae5304-0998-4492-8cb7-4214901a341b")
// 	// const result = await findList("53fbea48-4548-473d-b636-5f0a72d63393");
// 	const result = await findListsForUserQuery("484f1fec-ba97-43ea-84de-9604b95016ce");
// 	console.log(result);
// }

// main();

module.exports = { UserList, createUserListTable, putList, deleteList, findListsForUser, findListsForUserQuery, findList }