const state = {
  lockdown: false,
  lockdownReason: '',
  broadcasts: [],
  activity: [],
  startedAt: Date.now(),
};

function log(type, text) {
  state.activity.unshift({ t: new Date(), type, text: String(text).slice(0, 200) });
  if (state.activity.length > 200) state.activity.length = 200;
}

module.exports = { state, log };