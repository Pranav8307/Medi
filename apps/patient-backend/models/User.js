const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    role: {
        type: String,
        enum: ['patient', 'doctor', 'admin'],
        default: 'patient'
    },
    active: {
        type: Boolean,
        default: true
    },
    tokens: [{
        token: {
            type: String,
            required: true
        }
    }],
    specialization: {
        type: String,
        required: function() { return this.role === 'doctor'; }
    },
    profileImage: String,
    phoneNumber: String,
    address: String,
    dateOfBirth: Date,
    gender: {
        type: String,
        enum: ['male', 'female', 'other']
    }
}, {
    timestamps: true
});

// Allow same email across different roles (patient/doctor/admin), but keep unique per role.
userSchema.index({ email: 1, role: 1 }, { unique: true, name: 'uniq_email_role' });

// Virtual id accessor
userSchema.virtual('id').get(function() {
    return this._id.toString();
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    const user = this;
    if (user.isModified('password')) {
        user.password = await bcrypt.hash(user.password, 10);
    }
    next();
});

// Remove sensitive info when converting to JSON
userSchema.methods.toJSON = function() {
    const user = this.toObject();
    delete user.password;
    delete user.tokens;
    return user;
};

module.exports = mongoose.model('User', userSchema, 'patient_users');
