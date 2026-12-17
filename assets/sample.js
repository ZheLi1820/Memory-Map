const sampleFixture = {
  "status": "Synthetic demonstration only; locations are real approximate landmarks, memories are invented. Dates before 2026-12-16.",
  "users": [
    {
      "id": "u1",
      "displayName": "Alex",
      "currentRegion": "New York",
      "personalColor": "#B88986"
    },
    {
      "id": "u2",
      "displayName": "Sam",
      "currentRegion": "New York",
      "personalColor": "#839E9B"
    }
  ],
  "places": [
    {
      "id": "p1",
      "name": "Washington Square Park",
      "lat": 40.7308,
      "lng": -73.9973,
      "city": "New York",
      "country": "US"
    },
    {
      "id": "p2",
      "name": "Bryant Park",
      "lat": 40.7536,
      "lng": -73.9832,
      "city": "New York",
      "country": "US"
    },
    {
      "id": "sample-library",
      "name": "Seward Park Library",
      "lat": 40.7144,
      "lng": -73.9897,
      "city": "New York",
      "country": "US"
    },
    {
      "id": "sample-union",
      "name": "Union Square",
      "lat": 40.7359,
      "lng": -73.9911,
      "city": "New York",
      "country": "US"
    },
    {
      "id": "sample-pier",
      "name": "Little Island",
      "lat": 40.742,
      "lng": -74.0102,
      "city": "New York",
      "country": "US"
    },
    {
      "id": "sample-terminal",
      "name": "Grand Central Terminal",
      "lat": 40.7527,
      "lng": -73.9772,
      "city": "New York",
      "country": "US"
    }
  ],
  "memories": [
    {
      "id": "m1",
      "ownerId": "u1",
      "placeId": "p1",
      "occurredDate": "2026-03-05",
      "description": "A quiet morning walk.",
      "emotion": "calm",
      "privacy": "Only Me",
      "participantIds": [
        "u1"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "m2",
      "ownerId": "u1",
      "placeId": "p1",
      "occurredDate": "2026-10-12",
      "description": "Met a friend by the fountain.",
      "emotion": "joy",
      "privacy": "Collaborators Only",
      "participantIds": [
        "u1",
        "u2"
      ],
      "attachments": [],
      "milestone": true,
      "perspectives": [
        {
          "authorId": "u1",
          "text": "I felt at home.",
          "emotion": "joy",
          "color": "#D9A54E"
        },
        {
          "authorId": "u2",
          "text": "We talked for hours.",
          "emotion": "calm",
          "color": "#839E9B"
        }
      ]
    },
    {
      "id": "m3",
      "ownerId": "u1",
      "placeId": "p2",
      "occurredDate": "2026-12-05",
      "description": "A winter afternoon.",
      "emotion": "nostalgia",
      "privacy": "Only Me",
      "participantIds": [
        "u1"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-1",
      "ownerId": "u1",
      "placeId": "sample-terminal",
      "occurredDate": "2026-01-19",
      "description": "Held my suitcase under the blue ceiling until I could find the right exit.",
      "emotion": "hope",
      "privacy": "Only Me",
      "participantIds": [
        "u1"
      ],
      "attachments": [],
      "milestone": true
    },
    {
      "id": "sample-event-2",
      "ownerId": "u1",
      "placeId": "sample-library",
      "occurredDate": "2026-02-12",
      "description": "Sam and I found two reading lamps at the same long table.",
      "emotion": "calm",
      "privacy": "Collaborators Only",
      "participantIds": [
        "u1",
        "u2"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-3",
      "ownerId": "u1",
      "placeId": "sample-union",
      "occurredDate": "2026-04-18",
      "description": "We split a bag of cider doughnuts on the steps after class.",
      "emotion": "joy",
      "privacy": "Collaborators Only",
      "participantIds": [
        "u1",
        "u2"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-4",
      "ownerId": "u1",
      "placeId": "sample-pier",
      "occurredDate": "2026-05-09",
      "description": "Called home from the river. I stayed until the ferries switched their lights on.",
      "emotion": "sadness",
      "privacy": "Only Me",
      "participantIds": [
        "u1"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-5",
      "ownerId": "u1",
      "placeId": "p1",
      "occurredDate": "2026-06-21",
      "description": "Wrote a postcard by the fountain. For once I knew how to describe home.",
      "emotion": "love",
      "privacy": "Only Me",
      "participantIds": [
        "u1"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-6",
      "ownerId": "u1",
      "placeId": "sample-pier",
      "occurredDate": "2026-07-25",
      "description": "Walked back to the same railing with Sam and pointed out my ferry.",
      "emotion": "hope",
      "privacy": "Collaborators Only",
      "participantIds": [
        "u1",
        "u2"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-7",
      "ownerId": "u1",
      "placeId": "sample-library",
      "occurredDate": "2026-09-03",
      "description": "The reading room smelled exactly as it had on our first afternoon.",
      "emotion": "nostalgia",
      "privacy": "Only Me",
      "participantIds": [
        "u1"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-8",
      "ownerId": "u1",
      "placeId": "sample-union",
      "occurredDate": "2026-10-24",
      "description": "Bought pears at the market and took the long way to the train.",
      "emotion": "calm",
      "privacy": "Only Me",
      "participantIds": [
        "u1"
      ],
      "attachments": [],
      "milestone": false
    },
    {
      "id": "sample-event-9",
      "ownerId": "u1",
      "placeId": "sample-terminal",
      "occurredDate": "2026-11-17",
      "description": "Sam spotted me under the clock before I could send the platform number.",
      "emotion": "joy",
      "privacy": "Collaborators Only",
      "participantIds": [
        "u1",
        "u2"
      ],
      "attachments": [],
      "milestone": false
    }
  ],
  "friendships": [
    {
      "userIds": [
        "u1",
        "u2"
      ],
      "status": "accepted"
    }
  ],
  "expectedForU1": {
    "memoryCount": 12,
    "placeCount": 6,
    "cityCount": 1,
    "countryCount": 1,
    "recordedDays": 12,
    "repeatPlaces": 5,
    "mostRecordedPlace": "p1",
    "sharedCount": 5,
    "sharedCollaborators": 1,
    "ourMapCount": 5,
    "atCutoff_2026_10_12": 9,
    "joyFilterCount": 3
  }
};
