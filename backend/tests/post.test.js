const mongoose = require('mongoose');
const Zone = require('../src/models/Zone');
const Post = require('../src/models/Post');

const cityId = new mongoose.Types.ObjectId();
const zoneId = new mongoose.Types.ObjectId();

const makePost = (city) =>
    new Post({ author: new mongoose.Types.ObjectId(), city, zone: zoneId, content: 'Test post' });

beforeAll(async () => {
    await mongoose.connect('mongodb://127.0.0.1:27017/bymap_test');
    // Raw insert: only the zone-city link matters here
    await Zone.collection.insertOne({ _id: zoneId, city: cityId, name: 'Test zone' });
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test('accepts a zone from the same city', async () => {
    await expect(makePost(cityId).validate()).resolves.toBeUndefined();
});

test('rejects a zone from another city', async () => {
    await expect(makePost(new mongoose.Types.ObjectId()).validate())
        .rejects.toThrow('Zone does not belong to this city');
});