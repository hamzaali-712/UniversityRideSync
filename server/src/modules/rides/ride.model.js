const { Schema, model } = require('mongoose');

const rideSchema = new Schema(
  {
    driver: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Driver is required'],
      index: true,
    },
    origin: {
      type: String,
      required: [true, 'Origin is required'],
      trim: true,
      maxlength: [200, 'Origin cannot exceed 200 characters'],
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      maxlength: [200, 'Destination cannot exceed 200 characters'],
    },
    departureTime: {
      type: Date,
      required: [true, 'Departure time is required'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats is required'],
      min: [1, 'Must offer at least 1 seat'],
      max: [8, 'Cannot offer more than 8 seats'],
    },
    availableSeats: {
      type: Number,
      min: [0, 'Available seats cannot be negative'],
    },
    costShare: {
      type: Number,
      min: [0, 'Cost share cannot be negative'],
      max: [50000, 'Cost share is unreasonably high'],
      default: 0,
    },
    ridePreference: {
      type: String,
      enum: ['any', 'women_only', 'men_only'],
      default: 'any',
    },
    universityDomain: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    vehicleDescription: {
      type: String,
      trim: true,
      maxlength: [150, 'Vehicle description cannot exceed 150 characters'],
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: null,
    },
    status: {
      type: String,
      enum: ['open', 'full', 'cancelled', 'completed', 'closed'],
      default: 'open',
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

rideSchema.pre('save', function () {
  if (this.isNew) {
    this.availableSeats = this.totalSeats;
  }
});

rideSchema.index({ status: 1, departureTime: 1, ridePreference: 1 });
rideSchema.index({ driver: 1, status: 1 });

module.exports = model('Ride', rideSchema);
