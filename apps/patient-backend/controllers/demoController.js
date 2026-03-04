const User = require('../models/user');
const Appointment = require('../models/appointment');

const DEMO_DOCTORS = [
  {
    name: 'Dr Fresh Smile',
    email: 'demo.dentist@mediverse.ai',
    specialization: 'Dentist',
  },
  {
    name: 'Dr Heart Wise',
    email: 'demo.cardiologist@mediverse.ai',
    specialization: 'Cardiologist',
  },
  {
    name: 'Dr Bone Care',
    email: 'demo.orthopedic@mediverse.ai',
    specialization: 'Orthopedic',
  },
  {
    name: 'Dr Sparkle',
    email: 'demo.neurologist@mediverse.ai',
    specialization: 'Neurologist',
  },
];

function addDays(base, days, hour = 10, minute = 0) {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

exports.seedDemoData = async (req, res) => {
  try {
    const createdDoctors = [];
    const existingDoctors = [];

    for (const doc of DEMO_DOCTORS) {
      const existing = await User.findOne({ email: doc.email });
      if (existing) {
        existingDoctors.push(existing.name);
        continue;
      }

      const doctor = new User({
        name: doc.name,
        email: doc.email,
        password: 'DemoDoctor123',
        role: 'doctor',
        active: true,
        specialization: doc.specialization,
      });

      await doctor.save();
      createdDoctors.push(doctor.name);
    }

    const patientEmail = req.user.email;
    const existingDemoAppointments = await Appointment.find({
      patientEmail,
      notes: { $regex: /^demo-seed/i },
    }).limit(1);

    const createdAppointments = [];

    if (existingDemoAppointments.length === 0) {
      const now = new Date();
      const appointmentsToCreate = [
        {
          doctor: 'Dr Fresh Smile',
          datetime: addDays(now, 1, 17, 0),
          consultationType: 'Video Call',
          notes: 'demo-seed: dental consultation',
        },
        {
          doctor: 'Dr Heart Wise',
          datetime: addDays(now, 3, 11, 30),
          consultationType: 'In-Person',
          notes: 'demo-seed: cardiology follow-up',
        },
        {
          doctor: 'Dr Bone Care',
          datetime: addDays(now, 5, 9, 45),
          consultationType: 'Audio Call',
          notes: 'demo-seed: ortho review',
        },
      ];

      for (const item of appointmentsToCreate) {
        const appt = await Appointment.create({
          patientName: req.user.name,
          patientEmail,
          doctor: item.doctor,
          datetime: item.datetime,
          consultationType: item.consultationType,
          notes: item.notes,
          status: 'upcoming',
        });
        createdAppointments.push(appt);
      }
    }

    res.json({
      success: true,
      data: {
        doctors: {
          created: createdDoctors,
          existing: existingDoctors,
        },
        appointments: {
          createdCount: createdAppointments.length,
          created: createdAppointments.map((item) => ({
            id: item.id,
            doctor: item.doctor,
            datetime: item.datetime,
            consultationType: item.consultationType,
          })),
        },
      },
      message: createdAppointments.length > 0
        ? 'Demo doctors and appointments are ready.'
        : 'Demo doctors already exist and demo appointments were already seeded for this user.',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
